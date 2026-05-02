import { Intelligence } from '../models/intelligenceModel.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const getLeadershipCommandCenter = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        
        // Fetch all intelligence data in parallel
        console.log('Fetching intelligence data for tenant:', tenantId);
        const [
            riskMembers, 
            growthStats, 
            leadership, 
            growthTrends, 
            attendanceTrends, 
            financials, 
            departments
        ] = await Promise.all([
            Intelligence.getMemberRiskAssessment(tenantId),
            Intelligence.getGrowthPrediction(tenantId),
            Intelligence.getLeadershipVitality(tenantId),
            Intelligence.getGrowthTrends(tenantId),
            Intelligence.getAttendanceTrends(tenantId),
            Intelligence.getFinancialAnalytics(tenantId),
            Intelligence.getDepartmentMetrics(tenantId)
        ]);

        console.log('Intelligence data fetched successfully');
        
        // Build recommendations
        const recommendations = [];
        if (growthStats && growthStats.health_indicator === 'Needs Attention') {
            recommendations.push({
                type: 'warning',
                title: 'Attendance Decline',
                text: 'Weekly active members have dropped below 60% of the total base. Recommend a group check-in.'
            });
        }
        
        if (leadership) {
            leadership.forEach(dept => {
                if (dept.burnout_risk === 'High Load') {
                    recommendations.push({
                        type: 'alert',
                        title: 'Leader Burnout Risk',
                        text: `${dept.leader_name} (${dept.department_name}) is managing ${dept.staff_count} members. Recommend appointing an assistant.`
                    });
                }
            });
        }

        return sendSuccess(res, {
            summary: growthStats,
            risk_assessment: riskMembers,
            leadership_vitality: leadership,
            trends: {
                growth: growthTrends,
                attendance: attendanceTrends,
                financials: financials?.trends || [],
                categories: financials?.categories || []
            },
            departments,
            recommendations
        });
    } catch (error) {
        console.error('Intelligence error:', error.message);
        console.error(error.stack);
        return sendError(res, error.message || 'Internal server error', 500);
    }
};

export const getFinancialIntelligence = async (req, res) => {
    try {
        const consistency = await Intelligence.getFinancialAnalytics(req.user.tenant_id);
        return sendSuccess(res, consistency);
    } catch (error) {
        console.error('Financial intelligence error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};
