/**
 * 计算信访人员综合分
 * @param {Object} params - 计算参数
 * @param {number} params.typeScore - 诉求类型得分
 * @param {number} params.lengthScore - 文本长度得分
 * @param {number} params.sensitivityScore - 敏感度得分
 * @param {number} params.emotionScore - 情感倾向得分
 * @param {number} params.aggregationScore - 聚集度得分
 * @returns {Object} 综合分和风险等级
 */
function calculateComprehensiveScore(params) {
    const {
        typeScore,
        lengthScore,
        sensitivityScore,
        emotionScore,
        aggregationScore
    } = params;

    // 计算总分
    const totalScore = (
        typeScore * 0.04941 +
        lengthScore * 0.04941 +
        sensitivityScore * 0.36989 +
        emotionScore * 0.24075 +
        aggregationScore * 0.29054
    );

    // 判断风险等级
    let riskLevel = '';
    if (totalScore >= 0.5119 && totalScore <= 0.9504) {
        riskLevel = '低档位（风险较高）';
    } else if (totalScore > 0.9504 && totalScore <= 1.1509) {
        riskLevel = '中档位（风险中等）';
    } else if (totalScore > 1.1509 && totalScore <= 1.5675) {
        riskLevel = '高档位（风险较低）';
    } else {
        riskLevel = '未知风险等级';
    }

    return {
        totalScore: totalScore.toFixed(4),
        riskLevel: riskLevel
    };
} 