import db from '../config/db.js';
import { ImportLog, Migration } from '../models/importModel.js';
import { Member } from '../models/memberModel.js';
import { Department } from '../models/coreModels.js';
import { Readable } from 'stream';
import csv from 'csv-parser';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const uploadCsvMembers = async (req, res) => {
    if (!req.file) {
        return sendError(res, 'No CSV file uploaded', 400);
    }

    const tenantId = req.user.tenant_id;
    const mapping = JSON.parse(req.body.mapping || '{}');
    const options = JSON.parse(req.body.options || '{"duplicateStrategy": "skip"}');

    const results = [];
    let logId;
    try {
        logId = await ImportLog.create({
            tenant_id: tenantId,
            filename: req.file.originalname,
            total_records: 0
        });
    } catch (error) {
        console.error('Failed to create import log:', error);
        return sendError(res, 'Internal server error', 500);
    }

    let totalRows = 0;
    let successCount = 0;
    let failedCount = 0;
    let duplicateCount = 0;

    const stream = Readable.from(req.file.buffer);

    stream
        .pipe(csv())
        .on('data', (row) => {
            totalRows++;
            results.push(row);
        })
        .on('end', async () => {
            try {
                // Update total records in log
                await db.query('UPDATE import_logs SET total_records = ? WHERE id = ?', [totalRows, logId]);

                const connection = await db.getConnection();
                try {
                    await connection.beginTransaction();

                    for (let i = 0; i < results.length; i++) {
                        const row = results[i];
                        try {
                            const memberData = {
                                tenant_id: tenantId,
                                first_name: row[mapping.firstName],
                                last_name: row[mapping.lastName] || '',
                                email: row[mapping.email] ? row[mapping.email].trim().toLowerCase() : null,
                                phone: row[mapping.phone] ? row[mapping.phone].trim() : null,
                                gender: normalizeGender(row[mapping.gender]),
                                status: 'active'
                            };

                            if (!memberData.first_name) {
                                throw new Error('First name is required');
                            }

                            // Duplicate Check
                            const existing = await Migration.checkDuplicate(tenantId, memberData.email, memberData.phone);
                            if (existing) {
                                if (options.duplicateStrategy === 'skip') {
                                    duplicateCount++;
                                    continue;
                                }
                            }

                            // Create member using connection to stay within transaction
                            await connection.query(`
                                INSERT INTO members (
                                    tenant_id, first_name, last_name, email, phone, gender, status
                                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                            `, [
                                memberData.tenant_id, memberData.first_name, memberData.last_name,
                                memberData.email, memberData.phone, memberData.gender, memberData.status
                            ]);
                            successCount++;
                        } catch (error) {
                            failedCount++;
                            await ImportLog.logError(logId, i + 1, row, error.message);
                        }
                    }

                    await ImportLog.updateProgress(logId, {
                        success_count: successCount,
                        failed_count: failedCount,
                        duplicate_count: duplicateCount,
                        status: 'completed'
                    });

                    await connection.commit();
                    return sendSuccess(res, {
                        logId,
                        summary: {
                            total: totalRows,
                            success: successCount,
                            failed: failedCount,
                            duplicates: duplicateCount
                        }
                    }, 'Import completed');
                } catch (error) {
                    await connection.rollback();
                    throw error;
                } finally {
                    connection.release();
                }
            } catch (error) {
                console.error('Import processing error:', error);
                await ImportLog.updateProgress(logId, { status: 'failed' });
                return sendError(res, 'Import failed during processing', 500);
            }
        })
        .on('error', (error) => {
            console.error('Stream error:', error);
            return sendError(res, 'Error parsing CSV file', 500);
        });
};

const normalizeGender = (val) => {
    if (!val) return 'M';
    const g = val.toString().trim().toUpperCase();
    if (g === 'FEMALE' || g === 'F' || g === 'W') return 'F';
    return 'M';
};

export const processImport = async (req, res) => {
    const { filename, records, mapping, options } = req.body;
    const tenantId = req.user.tenant_id;

    if (!records || !Array.isArray(records)) {
        return sendError(res, 'No records provided', 400);
    }

    let logId;
    try {
        logId = await ImportLog.create({
            tenant_id: tenantId,
            filename,
            total_records: records.length
        });
    } catch (error) {
        console.error('Failed to create import log:', error);
        return sendError(res, 'Internal server error', 500);
    }

    let successCount = 0;
    let failedCount = 0;
    let duplicateCount = 0;

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        for (let i = 0; i < records.length; i++) {
            const row = records[i];
            try {
                const memberData = {
                    tenant_id: tenantId,
                    first_name: row[mapping.firstName],
                    last_name: row[mapping.lastName] || '',
                    email: row[mapping.email] ? row[mapping.email].trim().toLowerCase() : null,
                    phone: row[mapping.phone] ? row[mapping.phone].trim() : null,
                    gender: normalizeGender(row[mapping.gender]),
                    status: 'active'
                };

                if (!memberData.first_name) {
                    throw new Error('First name is required');
                }

                const existing = await Migration.checkDuplicate(tenantId, memberData.email, memberData.phone);
                if (existing) {
                    if (options.duplicateStrategy === 'skip') {
                        duplicateCount++;
                        continue;
                    } 
                }

                await connection.query(`
                    INSERT INTO members (
                        tenant_id, first_name, last_name, email, phone, gender, status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [
                    memberData.tenant_id, memberData.first_name, memberData.last_name,
                    memberData.email, memberData.phone, memberData.gender, memberData.status
                ]);
                successCount++;
            } catch (error) {
                failedCount++;
                await ImportLog.logError(logId, i + 1, row, error.message);
            }
        }

        await ImportLog.updateProgress(logId, {
            success_count: successCount,
            failed_count: failedCount,
            duplicate_count: duplicateCount,
            status: 'completed'
        });

        await connection.commit();
        return sendSuccess(res, {
            logId,
            summary: {
                total: records.length,
                success: successCount,
                failed: failedCount,
                duplicates: duplicateCount
            }
        }, 'Import completed');
    } catch (error) {
        await connection.rollback();
        console.error('Import processing error:', error);
        await ImportLog.updateProgress(logId, { status: 'failed' });
        return sendError(res, 'Import failed during processing', 500);
    } finally {
        connection.release();
    }
};

export const getImportErrors = async (req, res) => {
    try {
        const { logId } = req.params;
        const [errors] = await db.query('SELECT * FROM import_errors WHERE import_log_id = ?', [logId]);
        return sendSuccess(res, errors);
    } catch (error) {
        console.error('Get import errors error:', error);
        return sendError(res, 'Failed to fetch import errors', 500);
    }
};

export const getImportHistory = async (req, res) => {
    try {
        const history = await ImportLog.getHistory(req.user.tenant_id);
        return sendSuccess(res, history);
    } catch (error) {
        console.error('Get import history error:', error);
        return sendError(res, 'Failed to fetch import history', 500);
    }
};
