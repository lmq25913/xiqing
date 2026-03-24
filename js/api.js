/**
 * @fileoverview 西青区个人极端风险预警与管理系统 - 前端数据交互模块
 * 
 * @description
 * 本模块是西青区个人极端风险预警与管理系统的核心前端交互脚本
 * 实现了复杂的数据处理、可视化和实时更新机制
 * 
 * 系统核心功能：
 * 1. 风险分级预警
 *    - 高风险：0.5119 ≤ 综合分 ≤ 0.9504
 *    - 中风险：0.9504 < 综合分 ≤ 1.1509
 *    - 低风险：1.1509 < 综合分 ≤ 1.5675
 * 
 * 2. 数据处理特性
 *    - 动态获取并过滤信访人员数据
 *    - 实时滚动展示风险等级人员信息
 *    - 支持数据截断和悬停全文显示
 * 
 * 3. 技术实现
 *    - 使用jQuery进行异步数据请求
 *    - 采用liMarquee实现滚动列表
 *    - 提供友好的错误处理机制
 * 
 * @module 个人极端风险预警模块
 * @requires jQuery - 网络请求和DOM操作
 * @requires jquery.liMarquee - 列表滚动组件
 * 
 * @version 1.1.0
 * @author 西青区数据可视化团队
 * @copyright 西青区人民政府
 * @license 内部使用
 * 
 * @see {@link http://example.com/risk-warning-system 系统文档}
 */

/**
 * API调用工具类
 * @namespace
 */
const API = {
    /** 
     * API基础URL
     * @type {string}
     */
    baseURL: 'http://localhost:5000',

    /**
     * 通用GET请求方法
     * @param {string} endpoint - API端点路径
     * @returns {Promise<any>} 返回处理后的数据
     * @throws {Error} 当API请求失败或返回错误时抛出异常
     */
    async get(endpoint) {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`);
            const data = await response.json();
            if (!data.success) {
                throw new Error(data.error);
            }
            return data.data;
        } catch (error) {
            console.error('API请求错误:', error);
            throw error;
        }
    },

    /**
     * 获取图表1数据
     * @returns {Promise<Object>} 返回图表所需的数据对象
     */
    getChart1Data() {
        return this.get('/api/chart1');
    },

    /**
     * 获取图表2数据
     * @returns {Promise<Object>} 返回图表所需的数据对象
     */
    getChart2Data() {
        return this.get('/api/chart2');
    }
};

/**
 * 加载低风险信访人员预警数据
 * @function loadSanshiPeopleData
 * @description 从后端API获取1.1509 < 综合分 ≤ 1.5675的低风险信访人员数据
 * 
 * 数据处理流程：
 * 1. 请求'/api/petition/warning'接口
 * 2. 过滤高风险数据集中的低风险人员
 * 3. 动态渲染数据列表
 * 4. 实现数据的滚动展示
 * 
 * @requires jQuery - DOM操作
 * @requires jquery.liMarquee - 列表滚动效果
 * 
 * @throws {Error} 数据获取或处理失败时抛出异常
 */
function loadSanshiPeopleData() {
    $.ajax({
        url: '/api/petition/warning',
        type: 'GET',
        success: function(response) {
            if (response.success) {
                // 获取列表容器并清空现有内容
                const peopleList = $('#sanshiPeopleList');
                peopleList.empty();
                
                // 获取低风险数据并过滤
                const lowRiskData = response.data['high_level'].filter(warning => {
                    const score = parseFloat(warning.综合分);
                    return score > 1.1509 && score <= 1.5675;
                });
                
                // 如果有低风险数据，遍历并创建列表项
                if (lowRiskData.length > 0) {
                    lowRiskData.forEach(function(warning) {
                        peopleList.append(`
                            <li>
                                <p>
                                    <span class="name-content" data-full-name="${warning.姓名 || '未知'}">${truncateString(warning.姓名, 3)}</span>
                                    <span>${warning.电话 || '未知'}</span>
                                    <span class="petition-content" data-full-content="${warning.信访内容 || ''}">${truncateString(warning.信访内容, 8)}</span>
                                    <span>${warning.综合分 || '未知'}</span>
                                </p>
                            </li>
                        `);
                    });
                } else {
                    // 如果没有低风险数据，显示提示信息
                    peopleList.append(`
                        <li class="no-data">
                            <p>暂无低风险信访人员</p>
                        </li>
                    `);
                }
                
                // 重新初始化滚动效果
                $('.sanshi-wrap').liMarquee('destroy');
                $('.sanshi-wrap').liMarquee({
                    direction: 'up',     // 向上滚动
                    runshort: false,     // 内容不足时不滚动
                    scrollamount: 20     // 滚动速度
                });
            }
        },
        error: function(error) {
            console.error('获取低风险信访人员信息失败:', error);
        }
    });
}

/**
 * 加载中风险信访人员预警数据
 * @function loadMentalMissingData
 * @description 从后端API获取0.9504 < 综合分 ≤ 1.1509的中风险信访人员数据
 * 
 * 数据处理流程：
 * 1. 请求'/api/petition/warning'接口
 * 2. 过滤中风险数据集中的中风险人员
 * 3. 动态渲染数据列表
 * 4. 实现数据的滚动展示
 * 
 * @requires jQuery - DOM操作
 * @requires jquery.liMarquee - 列表滚动效果
 * 
 * @throws {Error} 数据获取或处理失败时抛出异常
 */
function loadMentalMissingData() {
    $.ajax({
        url: '/api/petition/warning',
        type: 'GET',
        success: function(response) {
            if (response.success) {
                // 获取列表容器并清空现有内容
                const patientList = $('#patientList');
                patientList.empty();
                
                // 获取中风险数据并过滤
                const middleRiskData = response.data['middle_level'].filter(warning => {
                    const score = parseFloat(warning.综合分);
                    return score > 0.9504 && score <= 1.1509;
                });
                
                // 如果有中风险数据，遍历并创建列表项
                if (middleRiskData.length > 0) {
                    middleRiskData.forEach(function(warning) {
                        patientList.append(`
                            <li>
                                <p>
                                    <span class="name-content" data-full-name="${warning.姓名 || '未知'}">${truncateStringn(warning.姓名, 3)}</span>
                                    <span>${warning.电话 || '未知'}</span>
                                    <span class="petition-content" data-full-content="${warning.信访内容 || ''}">${truncateString(warning.信访内容, 8)}</span>
                                    <span>${warning.综合分 || '未知'}</span>
                                </p>
                            </li>
                        `);
                    });
                } else {
                    // 如果没有中风险数据，显示提示信息
                    patientList.append(`
                        <li class="no-data">
                            <p>暂无中风险信访人员</p>
                        </li>
                    `);
                }
                
                // 重新初始化滚动效果
                $('.mental-health-wrap').liMarquee('destroy');
                $('.mental-health-wrap').liMarquee({
                    direction: 'up',     // 向上滚动
                    runshort: false,     // 内容不足时不滚动
                    scrollamount: 20     // 滚动速度
                });
            }
        },
        error: function(error) {
            console.error('获取中风险信访人员信息失败:', error);
        }
    });
}

/**
 * 加载并显示最新非警矛盾信息数据
 * @function
 * @description 从后端获取最新的非警矛盾信息，并以表格形式展示
 * @requires jQuery
 */
function loadLatestConflicts() {
    $.ajax({
        url: '/api/conflict/latest',
        type: 'GET',
        success: function(response) {
            if (response.success) {
                // 获取表格容器并清空现有内容
                const conflictList = $('#conflictList');
                conflictList.empty();
                
                // 遍历数据并创建表格行
                response.data.forEach(function(conflict, index) {
                    conflictList.append(`
                        <tr>
                            <td><span>${index + 1}</span></td>
                            <td>${conflict.报警时间 || '未知'}</td>
                            <td>${conflict.报警电话 || '未知'}</td>
                            <td>${conflict.报警类别 || '未知'}</td>
                        </tr>
                    `);
                });
            }
        },
        error: function(error) {
            console.error('获取非警矛盾信息失败:', error);
        }
    });
}

/**
 * 加载并显示精神障碍患者关系统计图表
 * @function
 * @description 从后端获取精神障碍患者与监护人关系的统计数据，并使用ECharts绘制饼图
 * @requires jQuery
 * @requires echarts
 */
function loadMentalRelationshipStats() {
    $.ajax({
        url: '/api/mental/relationship/stats',
        type: 'GET',
        success: function(response) {
            if (response.success) {
                const data = response.data;
                // 获取图表容器并初始化ECharts实例
                const chartDom = document.getElementById('guardianRelationshipChart');
                const myChart = echarts.init(chartDom);
                
                // 配置图表选项
                const option = {
                    tooltip: {
                        show: false  // 关闭悬浮提示
                    },
                    legend: {
                        show: false  // 隐藏图例
                    },
                    series: [
                        {
                            name: '与患者关系',
                            type: 'pie',          // 饼图类型
                            radius: '65%',        // 饼图大小
                            center: ['50%', '58%'], // 饼图位置
                            roseType: false,      // 关闭南丁格尔玫瑰图效果
                            // 设置饼图样式
                            itemStyle: {
                                borderRadius: 0,
                                borderColor: '#042648',
                                borderWidth: 2
                            },
                            // 设置标签样式
                            label: {
                                show: true,
                                position: 'outside',
                                formatter: function(params) {
                                    return `${params.name}\n${params.value}人`;
                                },
                                color: '#fff',
                                fontSize: 14,
                                lineHeight: 20,
                                alignTo: 'edge',
                                edgeDistance: '20%',  // 文字到边缘的距离
                                distanceToLabelLine: 5
                            },
                            // 设置标签引导线
                            labelLine: {
                                show: true,
                                length: 20,        // 第一段线长
                                length2: 35,       // 第二段线长
                                maxSurfaceAngle: 80,
                                lineStyle: {
                                    color: '#fff',
                                    width: 1
                                }
                            },
                            // 设置标签布局
                            labelLayout: {
                                hideOverlap: true,    // 隐藏重叠标签
                                moveOverlap: 'shiftY', // 移动重叠标签
                                draggable: true       // 允许拖动标签
                            },
                            // 设置饼图颜色
                            color: [
                                '#4992ff',
                                '#7cffb2',
                                '#fddd60',
                                '#ff6e76',
                                '#58d9f9',
                                '#05c091',
                                '#ff8a45',
                                '#8d48e3',
                                '#dd79ff'
                            ],
                            // 转换数据格式
                            data: data.map(item => ({
                                name: item.relationship,
                                value: item.count
                            }))
                        }
                    ]
                };
                
                // 应用图表配置
                myChart.setOption(option);
                
                // 添加窗口大小改变时的自适应处理
                window.addEventListener('resize', function() {
                    myChart.resize();
                });
            }
        },
        error: function(error) {
            console.error('获取精神障碍患者关系统计数据失败:', error);
        }
    });
}

/**
 * 截取字符串到指定长度，超出部分用省略号代替
 * @param {string} str - 原始字符串
 * @param {number} length - 截取长度
 * @returns {string} 截取后的字符串
 */
function truncateStringn(str, length) {
    if (!str) return '未知';
    return str.length > length ? str.substring(0, length) : str;
}

function truncateString(str, length) {
    if (!str) return '未知';
    return str.length > length ? str.substring(0, length) + '...' : str;
}

/**
 * 加载高风险信访人员预警数据
 * @function loadPetitionWarningData
 * @description 从后端API获取0.5119 ≤ 综合分 ≤ 0.9504的高风险信访人员数据
 * 
 * 数据处理流程：
 * 1. 请求'/api/petition/warning'接口
 * 2. 过滤低风险数据集中的高风险人员
 * 3. 动态渲染数据列表
 * 4. 实现数据的滚动展示
 * 
 * @requires jQuery - DOM操作
 * @requires jquery.liMarquee - 列表滚动效果
 * 
 * @throws {Error} 数据获取或处理失败时抛出异常
 */
function loadPetitionWarningData() {
    $.ajax({
        url: '/api/petition/warning',
        type: 'GET',
        success: function(response) {
            if (response.success) {
                // 获取列表容器并清空现有内容
                const warningList = $('#petitionWarningList');
                warningList.empty();
                
                // 获取高风险数据并过滤
                const highRiskData = response.data['low_level'].filter(warning => {
                    const score = parseFloat(warning.综合分);
                    return score >= 0.5119 && score <= 0.9504;
                });
                
                // 遍历高风险数据并创建列表项
                highRiskData.forEach(function(warning) {
                    warningList.append(`
                        <li>
                            <p>
                                <span>${warning.姓名 || '未知'}</span>
                                <span>${warning.电话 || '未知'}</span>
                                <span class="petition-content" data-full-content="${warning.信访内容 || ''}">${truncateString(warning.信访内容, 15)}</span>
                                <span>${warning.综合分 || '未知'}</span>
                            </p>
                        </li>
                    `);
                });
                
                // 如果没有高风险数据，显示提示信息
                if (highRiskData.length === 0) {
                    warningList.append(`
                        <li class="no-data">
                            <p>暂无高风险信访人员</p>
                        </li>
                    `);
                }
                
                // 重新初始化滚动效果
                $('.petition-warning-wrap').liMarquee('destroy');
                $('.petition-warning-wrap').liMarquee({
                    direction: 'up',     // 向上滚动
                    runshort: false,     // 内容不足时不滚动
                    scrollamount: 20     // 滚动速度
                });
            }
        },
        error: function(error) {
            console.error('获取信访人员预警信息失败:', error);
        }
    });
}

/**
 * 页面初始化函数
 * @function
 * @description 页面加载完成后执行的初始化操作
 * @requires jQuery
 * @requires jquery.liMarquee
 */
$(document).ready(function() {
    // 初始化滚动区域
    $('.sanshi-wrap').liMarquee({
        direction: 'up',     // 向上滚动
        runshort: false,     // 内容不足时不滚动
        scrollamount: 20     // 滚动速度
    });
    
    $('.mental-health-wrap').liMarquee({
        direction: 'up',     // 向上滚动
        runshort: false,     // 内容不足时不滚动
        scrollamount: 20     // 滚动速度
    });
    
    // 页面初始化数据加载
    // 按顺序加载各风险等级的信访人员预警数据和其他统计信息
    // 初始加载完成后，每60秒自动刷新一次数据
    loadSanshiPeopleData();          // 加载低风险信访人员预警数据
    loadMentalMissingData();         // 加载中风险信访人员预警数据
    loadLatestConflicts();           // 加载最新非警矛盾信息数据
    loadMentalRelationshipStats();   // 加载精神障碍患者关系统计数据
    loadPetitionWarningData();       // 加载高风险信访人员预警数据
    
    // 设置定时刷新（每60秒刷新一次）
    setInterval(loadSanshiPeopleData, 60000);
    setInterval(loadMentalMissingData, 60000);
    setInterval(loadLatestConflicts, 60000);
    setInterval(loadMentalRelationshipStats, 60000);
    setInterval(loadPetitionWarningData, 60000);

    // 添加信访内容悬停事件
    $(document).on('mouseenter', '.petition-content', function() {
        const fullContent = $(this).data('full-content');
        
        // 如果有完整内容，则显示
        if (fullContent) {
            // 创建悬浮提示框
            const tooltip = $(`
                <div class="petition-content-tooltip">
                    <div class="tooltip-content">${fullContent}</div>
                </div>
            `);
            
            // 定位和显示提示框
            $('body').append(tooltip);
            
            const $this = $(this);
            const offset = $this.offset();
            
            tooltip.css({
                top: offset.top + $this.outerHeight() + 5,
                left: offset.left
            }).fadeIn(200);
        }
    }).on('mouseleave', '.petition-content', function() {
        // 移除悬浮提示框
        $('.petition-content-tooltip').remove();
    });

    // 添加姓名悬停事件
    $(document).on('mouseenter', '.name-content', function() {
        const fullName = $(this).data('full-name');
        
        // 如果有完整姓名，则显示
        if (fullName) {
            // 创建悬浮提示框
            const tooltip = $(`
                <div class="name-content-tooltip">
                    <div class="tooltip-content">${fullName}</div>
                </div>
            `);
            
            // 定位和显示提示框
            $('body').append(tooltip);
            
            const $this = $(this);
            const offset = $this.offset();
            
            tooltip.css({
                top: offset.top + $this.outerHeight() + 5,
                left: offset.left
            }).fadeIn(200);
        }
    }).on('mouseleave', '.name-content', function() {
        // 移除悬浮提示框
        $('.name-content-tooltip').remove();
    });
}); 