/**
 * 页面加载完成后的回调函数
 * 用于隐藏加载动画
 */
$(window).load(function() {
    $(".loading").fadeOut()
})

/**
 * 页面DOM加载完成后的初始化函数
 * 调用所有图表的初始化函数
 */
$(function() {
    // 初始化所有图表
    echarts_1();  // 初始化人员类别统计饼图
    echarts_2();  // 初始化最近7天信访数据折线图
    echarts_4();  // 初始化精神疾病诊断统计图
    zb1();        // 初始化总人数统计环形图
    zb2();        // 初始化男性占比环形图
    zb3();        // 初始化女性占比环形图
    zb6();        // 初始化60岁以上人员占比环形图
    zb5();        // 初始化40-60岁人员占比环形图
    zb4();        // 初始化40岁以下人员占比环形图

    /**
     * @function echarts_1
     * @description 初始化人员类别统计饼图
     * 从API获取数据并展示不同类别人员的分布情况
     */
    function echarts_1() {
        // 基于准备好的dom，初始化echarts实例
        var myChart = echarts.init(document.getElementById('echart1'));

        // 从API获取人员类别统计数据
        $.ajax({
            url: '/api/people/category/stats',
            type: 'GET',
            success: function(response) {
                if (response.success) {
                    const data = response.data;
                    
                    // 准备图表配置
                    const option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',
                            formatter: "{b} : {c}人 ({d}%)"  // 显示格式：类别 : 人数 (占比%)
                        },
                        // 配置图例
                        legend: {
                            orient: 'vertical',  // 垂直布局
                            right: '-1%',        // 右侧位置
                            top: 'middle',       // 垂直居中
                            itemGap: 20,         // 图例项间距
                            data: data.map(item => item.name),  // 从数据中提取类别名称
                            icon: 'circle',      // 图例标记的图形为圆形
                            textStyle: {
                                color: 'rgba(255,255,255,.6)',  // 图例文字颜色
                                fontSize: '14'                   // 图例文字大小
                            }
                        },
                        calculable: true,  // 是否启用拖拽重计算特性
                        // 配置图表系列
                        series: [{
                            name: '人员类别统计',
                            // 使用五种不同的颜色
                            color: ['#fddd60', '#ff6e76', '#05c091', '#8d48e3', '#4992ff'],
                            type: 'pie',           // 图表类型：饼图
                            startAngle: 0,         // 起始角度
                            radius: [51, 100],     // 饼图的内外半径
                            center: ['38%', '50%'], // 饼图的中心位置
                            roseType: 'area',      // 南丁格尔玫瑰图模式
                            avoidLabelOverlap: false, // 是否启用标签防重叠
                            // 配置标签样式
                            label: {
                                normal: {
                                    show: true,
                                    formatter: '{b}\n{c}人',  // 显示格式：类别名称和人数
                                    textStyle: {
                                        fontSize: 12
                                    }
                                },
                                emphasis: {
                                    show: true
                                }
                            },
                            // 配置标签引导线
                            labelLine: {
                                normal: {
                                    show: true,
                                    length: 10,    // 第一段引导线长度
                                    length2: 15    // 第二段引导线长度
                                },
                                emphasis: {
                                    show: true
                                }
                            },
                            data: data  // 使用API返回的数据
                        }]
                    };

                    // 使用配置项和数据显示图表
                    myChart.setOption(option);
                } else {
                    console.error('获取数据失败:', response.error);
                }
            },
            error: function(xhr, status, error) {
                console.error('API请求失败:', error);
            }
        });

        // 监听窗口大小变化，调整图表大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @function echarts_2
     * @description 初始化最近7天信访数据折线图
     * 从API获取数据并实时更新显示最近7天的来信、来访、网信和市长信箱的数据趋势
     */
    function echarts_2() {
        // 基于准备好的dom，初始化echarts实例
        var myChart = echarts.init(document.getElementById('echart2'));
        let lastData = null; // 用于存储上一次的数据，避免重复更新相同的数据

        /**
         * @function updateChart
         * @description 更新图表数据的内部函数
         * 从API获取最新数据并更新图表显示
         */
        function updateChart() {
            console.log('开始更新图表数据...');
            // 发起API请求获取最近7天的信访数据
            fetch('/api/petition/stats/last7days')
                .then(response => {
                    console.log('API响应状态:', response.status);
                    return response.json();
                })
                .then(result => {
                    console.log('获取到的数据:', result);
                    if (result.success) {
                        // 检查数据是否有变化
                        if (lastData && JSON.stringify(lastData) === JSON.stringify(result.data)) {
                            console.log('数据未发生变化，不更新图表');
                            return; // 如果数据没有变化，不更新图表
                        }
                        
                        console.log('数据发生变化，更新图表');
                        // 更新lastData
                        lastData = result.data;

                        // 配置图表选项
                        const option = {
                            // 配置提示框组件
                            tooltip: {
                                trigger: 'axis',  // 触发类型：坐标轴触发
                                axisPointer: {    // 坐标轴指示器配置
                                    lineStyle: {
                                        color: '#dddc6b'  // 指示线颜色
                                    }
                                }
                            },
                            // 配置图例
                            legend: {
                                top: '0%',   // 图例顶部对齐
                                data: ['来信', '来访', '网信', '市长信箱'],  // 图例数据
                                textStyle: {
                                    color: 'rgba(255,255,255,.5)',  // 图例文字颜色
                                    fontSize: '12',                  // 图例文字大小
                                }
                            },
                            // 配置网格
                            grid: {
                                left: '3%',    // 左边距
                                top: '30',     // 顶部边距
                                right: '4%',   // 右边距
                                bottom: '5%',  // 底部边距
                                containLabel: true  // 包含坐标轴文字
                            },
                            // 配置X轴
                            xAxis: [{
                                type: 'category',      // 类型：类目轴
                                boundaryGap: false,    // 不留白
                                axisLabel: {          // 坐标轴文字配置
                                    textStyle: {
                                        color: 'rgba(255,255,255,.6)',  // 文字颜色
                                        fontSize: 12,                   // 文字大小
                                    },
                                    margin: 12,   // 文字与轴线距离
                                    rotate: 0,     // 文字不旋转
                                    interval: 0    // 强制显示所有标签
                                },
                                axisLine: {       // 坐标轴线配置
                                    lineStyle: {
                                        color: 'rgba(255,255,255,.2)'  // 轴线颜色
                                    }
                                },
                                data: result.data.dates  // X轴数据：日期
                            }],
                            // 配置Y轴
                            yAxis: [{
                                type: 'value',    // 类型：数值轴
                                name: '人数',     // 轴名称
                                nameTextStyle: {  // 轴名称文字样式
                                    color: 'rgba(255,255,255,.8)',
                                    fontSize: 12,
                                    padding: [0, 0, 0, -30]  // 文字位置微调
                                },
                                axisTick: {show: false},  // 不显示刻度
                                axisLine: {              // 轴线配置
                                    lineStyle: {
                                        color: 'rgba(255,255,255,.1)'
                                    }
                                },
                                axisLabel: {            // 轴文字配置
                                    textStyle: {
                                        color: 'rgba(255,255,255,.6)',
                                        fontSize: 12,
                                    }
                                },
                                splitLine: {           // 分隔线配置
                                    lineStyle: {
                                        color: 'rgba(255,255,255,.1)'
                                    }
                                }
                            }],
                            // 配置数据系列
                            series: [
                                {
                                    name: '来信',        // 系列名称
                                    type: 'line',       // 图表类型：线图
                                    smooth: true,       // 平滑曲线
                                    symbol: 'circle',   // 标记的图形：圆形
                                    symbolSize: 5,      // 标记的大小
                                    showSymbol: false,  // 默认不显示标记
                                    lineStyle: {        // 线条样式
                                        normal: {
                                            width: 2
                                        }
                                    },
                                    areaStyle: {        // 区域填充样式
                                        normal: {
                                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                                offset: 0,
                                                color: 'rgba(24, 163, 64, 0.3)'
                                            }, {
                                                offset: 0.8,
                                                color: 'rgba(24, 163, 64, 0)'
                                            }], false),
                                            shadowColor: 'rgba(0, 0, 0, 0.1)',
                                            shadowBlur: 10
                                        }
                                    },
                                    itemStyle: {        // 折线拐点样式
                                        normal: {
                                            color: '#cdba00',
                                            borderColor: 'rgba(137,189,2,0.27)',
                                            borderWidth: 12
                                        }
                                    },
                                    data: result.data.letter  // 来信数据
                                },
                                {
                                    name: '来访',
                                    type: 'line',
                                    smooth: true,
                                    symbol: 'circle',
                                    symbolSize: 5,
                                    showSymbol: false,
                                    lineStyle: {
                                        normal: {
                                            width: 2
                                        }
                                    },
                                    areaStyle: {
                                        normal: {
                                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                                offset: 0,
                                                color: 'rgba(39, 122,206, 0.3)'
                                            }, {
                                                offset: 0.8,
                                                color: 'rgba(39, 122,206, 0)'
                                            }], false),
                                            shadowColor: 'rgba(0, 0, 0, 0.1)',
                                            shadowBlur: 10
                                        }
                                    },
                                    itemStyle: {
                                        normal: {
                                            color: '#277ace',
                                            borderColor: 'rgba(0,136,212,0.2)',
                                            borderWidth: 12
                                        }
                                    },
                                    data: result.data.visit
                                },
                                {
                                    name: '网信',
                                    type: 'line',
                                    smooth: true,
                                    symbol: 'circle',
                                    symbolSize: 5,
                                    showSymbol: false,
                                    lineStyle: {
                                        normal: {
                                            width: 2
                                        }
                                    },
                                    areaStyle: {
                                        normal: {
                                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                                offset: 0,
                                                color: 'rgba(39, 122,206, 0.3)'
                                            }, {
                                                offset: 0.8,
                                                color: 'rgba(39, 122,206, 0)'
                                            }], false),
                                            shadowColor: 'rgba(0, 0, 0, 0.1)',
                                            shadowBlur: 10
                                        }
                                    },
                                    itemStyle: {
                                        normal: {
                                            color: '#67E0E3',
                                            borderColor: 'rgba(10,148,236,0.5)',
                                            borderWidth: 12
                                        }
                                    },
                                    data: result.data.online
                                },
                                {
                                    name: '市长信箱',
                                    type: 'line',
                                    smooth: true,
                                    symbol: 'circle',
                                    symbolSize: 5,
                                    showSymbol: false,
                                    lineStyle: {
                                        normal: {
                                            width: 2
                                        }
                                    },
                                    areaStyle: {
                                        normal: {
                                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{
                                                offset: 0,
                                                color: 'rgba(255, 110, 118, 0.3)'
                                            }, {
                                                offset: 0.8,
                                                color: 'rgba(255, 110, 118, 0)'
                                            }], false),
                                            shadowColor: 'rgba(0, 0, 0, 0.1)',
                                            shadowBlur: 10
                                        }
                                    },
                                    itemStyle: {
                                        normal: {
                                            color: '#ff6e76',
                                            borderColor: 'rgba(255,110,118,0.5)',
                                            borderWidth: 12
                                        }
                                    },
                                    data: result.data.mayor_mailbox
                                }
                            ]
                        };

                        console.log('设置图表配置');
                        // 使用配置项和数据显示图表
                        myChart.setOption(option);
                    } else {
                        console.error('获取数据失败:', result.error);
                    }
                })
                .catch(error => {
                    console.error('API请求失败:', error);
                });
        }

        // 首次加载
        console.log('初始化图表...');
        updateChart();

        // 每60秒刷新一次数据
        setInterval(updateChart, 60000);

        // 监听窗口大小变化，调整图表大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @function echarts_4
     * @description 初始化精神疾病诊断统计图表
     * 展示不同精神疾病类型的患者数量分布情况
     */
    function echarts_4() {
        // 基于准备好的dom，初始化echarts实例
        var myChart = echarts.init(document.getElementById('echart4'));

        // 设置加载动画，提升用户体验
        myChart.showLoading();
        
        // 从后端API获取精神疾病诊断统计数据
        fetch('/api/mental/diagnosis/stats')
            .then(response => response.json())
            .then(result => {
                // 隐藏加载动画
                myChart.hideLoading();
                
                if (result.success) {
                    // 配置图表选项
                    const option = {
                        // 配置标题
                        title: {
                            textStyle: {
                                color: '#fff',     // 标题文字颜色
                                fontSize: 16       // 标题文字大小
                            },
                            top: 5,               // 标题顶部边距
                            left: 'center'        // 标题水平居中
                        },
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'axis',      // 触发类型：坐标轴触发
                            axisPointer: {
                                type: 'shadow'    // 指示器类型：阴影
                            }
                        },
                        // 配置图表布局
                        grid: {
                            left: '5%',           // 左边距
                            right: '5%',          // 右边距
                            bottom: '1%',         // 底部边距
                            top: '15%',           // 顶部边距
                            containLabel: true     // 包含坐标轴文字
                        },
                        // 配置X轴
                        xAxis: {
                            type: 'category',     // 类型：类目轴
                            data: result.data.categories,  // X轴数据：疾病类别
                            axisLine: {           // 坐标轴线配置
                                lineStyle: {
                                    color: 'rgba(255,255,255,1)'  // 轴线颜色
                                }
                            },
                            axisLabel: {          // 坐标轴文字配置
                                color: 'rgba(255,255,255,.8)',  // 文字颜色
                                fontSize: 12,                    // 文字大小
                                interval: 0,                     // 强制显示所有标签
                                formatter: function (value) {    // 自定义标签格式化
                                    // 处理括号内的文字
                                    let parts = value.split('(');
                                    if (parts.length > 1) {
                                        // 如果有括号，分两行显示
                                        return parts[0] + '\n(' + parts[1];
                                    } else {
                                        // 如果文字超过5个字，每5个字换一行
                                        let result = '';
                                        for (let i = 0; i < value.length; i += 5) {
                                            result += value.substr(i, 5);
                                            if (i + 5 < value.length) {
                                                result += '\n';
                                            }
                                        }
                                        return result;
                                    }
                                },
                                lineHeight: 18,                  // 行高
                                padding: [15, 0, 0, 0],         // 内边距
                                margin: 20,                      // 外边距
                                align: 'center',                 // 水平对齐方式
                                verticalAlign: 'middle'          // 垂直对齐方式
                            },
                            axisTick: {                         // 坐标轴刻度配置
                                alignWithLabel: true,           // 刻度与标签对齐
                                length: 5,                      // 刻度线长度
                                lineStyle: {
                                    color: 'rgba(255,255,255,.6)'  // 刻度线颜色
                                }
                            }
                        },
                        // 配置Y轴
                        yAxis: {
                            type: 'value',        // 类型：数值轴
                            name: '人数',         // 轴名称
                            nameTextStyle: {      // 轴名称文字样式
                                color: 'rgba(255,255,255,.8)',  // 文字颜色
                                fontSize: 12,                    // 文字大小
                                padding: [0, 30, 0, 0]          // 内边距
                            },
                            axisLine: {          // 坐标轴线配置
                                lineStyle: {
                                    color: 'rgba(255,255,255,1)'  // 轴线颜色
                                }
                            },
                            axisLabel: {         // 坐标轴文字配置
                                color: 'rgba(255,255,255,.8)',  // 文字颜色
                                fontSize: 12                     // 文字大小
                            },
                            splitLine: {         // 分隔线配置
                                show: true,
                                lineStyle: {
                                    color: "rgba(255,255,255,.1)"  // 分隔线颜色
                                }
                            }
                        },
                        // 配置数据系列
                        series: [{
                            name: '患者数量',    // 系列名称
                            type: 'bar',         // 图表类型：柱状图
                            data: result.data.counts,  // 数据：各类疾病患者数量
                            itemStyle: {         // 柱子样式配置
                                color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [{
                                    offset: 0,
                                    color: '#83bff6'  // 渐变色起始色
                                }, {
                                    offset: 0.5,
                                    color: '#37A2DA'  // 渐变色中间色
                                }, {
                                    offset: 1,
                                    color: '#2f89cf'  // 渐变色结束色
                                }])
                            },
                            label: {            // 数据标签配置
                                show: true,
                                position: 'top',  // 标签位置
                                distance: 10,     // 标签距离
                                textStyle: {
                                    color: '#fff',     // 文字颜色
                                    fontSize: 14,      // 文字大小
                                    fontWeight: 'bold' // 文字粗细
                                }
                            },
                            barWidth: '35%'     // 柱子宽度
                        }]
                    };
                    
                    // 使用配置项和数据显示图表
                    myChart.setOption(option);
                } else {
                    console.error('API返回错误:', result);
                    // 显示错误提示
                    myChart.setOption({
                        title: {
                            text: '数据加载失败',
                            textStyle: {
                                color: '#fff',
                                fontSize: 16
                            },
                            left: 'center',
                            top: 'center'
                        }
                    });
                }
            })
            .catch(error => {
                console.error('获取数据失败:', error);
                myChart.hideLoading();
                // 显示错误提示
                myChart.setOption({
                    title: {
                        text: '数据加载失败',
                        textStyle: {
                            color: '#fff',
                            fontSize: 16
                        },
                        left: 'center',
                        top: 'center'
                    }
                });
            });

        // 监听窗口大小变化，调整图表大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染总人数统计图表
     * @function zb1
     * @returns {void}
     */
    function zb1() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb1'));
        
        // 从后端API获取总人数数据
        fetch('/api/sanshi/total')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取总人数，如果数据为空则默认为0
                    var total = result.data.total || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#36DBFF',  // 图表主色调：亮蓝色
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: total,  // 数据值：总人数
                                name: '总人数',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: total + '',  // 格式化显示数值
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 0,
                                name: '空',
                                label: {
                                    normal: {
                                        // 自定义标签显示格式
                                        formatter: function(params) {
                                            return '总人数'  // 显示标题文本
                                        },
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                },
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    },
                                    emphasis: {
                                        color: '#fff'  // 鼠标悬停时的颜色：白色
                                    }
                                },
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染男性人员占比统计图表
     * @function zb2
     * @returns {void}
     */
    function zb2() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb2'));
        
        // 从后端API获取性别比例数据
        fetch('/api/sanshi/gender-ratio')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取男性比例，如果数据为空则默认为0
                    var maleRatio = result.data.male_ratio || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#00FF9D',  // 图表主色调：荧光绿
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: maleRatio,  // 数据值：男性占比
                                name: '男性占比',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: maleRatio + '%',  // 格式化显示：数值后加百分号
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 100 - maleRatio,  // 数据值：剩余比例
                                name: '其他',  // 数据名称
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    }
                                },
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: '男性占比',  // 显示标题文本
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                }
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染女性人员占比统计图表
     * @function zb3
     * @returns {void}
     */
    function zb3() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb3'));
        
        // 从后端API获取性别比例数据
        fetch('/api/sanshi/gender-ratio')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取女性比例，如果数据为空则默认为0
                    var femaleRatio = result.data.female_ratio || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#A17BFD',  // 图表主色调：淡紫色
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: femaleRatio,  // 数据值：女性占比
                                name: '女性占比',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: femaleRatio + '%',  // 格式化显示：数值后加百分号
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 100 - femaleRatio,  // 数据值：剩余比例
                                name: '其他',  // 数据名称
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    }
                                },
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: '女性占比',  // 显示标题文本
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                }
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染60岁以上人员占比统计图表
     * @function zb6
     * @returns {void}
     */
    function zb6() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb6'));
        
        // 从后端API获取年龄比例数据
        fetch('/api/sanshi/age-ratio')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取60岁以上人员比例，如果数据为空则默认为0
                    var above60Ratio = result.data.above_60_ratio || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#FF7849',  // 图表主色调：珊瑚橙
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: above60Ratio,  // 数据值：60岁以上占比
                                name: '60岁以上',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: above60Ratio + '%',  // 格式化显示：数值后加百分号
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 100 - above60Ratio,  // 数据值：剩余比例
                                name: '其他',  // 数据名称
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    }
                                },
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: '60岁以上',  // 显示标题文本
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                }
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染40岁以下人员占比统计图表
     * @function zb4
     * @returns {void}
     */
    function zb4() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb4'));
        
        // 从后端API获取年龄比例数据
        fetch('/api/sanshi/age-ratio')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取40岁以下人员比例，如果数据为空则默认为0
                    var under40Ratio = result.data.under_40_ratio || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#FF4E9D',  // 图表主色调：玫红色
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: under40Ratio,  // 数据值：40岁以下占比
                                name: '40岁以下',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: under40Ratio + '%',  // 格式化显示：数值后加百分号
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 100 - under40Ratio,  // 数据值：剩余比例
                                name: '其他',  // 数据名称
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    }
                                },
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: '40岁以下',  // 显示标题文本
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                }
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    /**
     * @description 初始化并渲染40-60岁人员占比统计图表
     * @function zb5
     * @returns {void}
     */
    function zb5() {
        // 初始化ECharts实例，将图表挂载到指定DOM节点
        var myChart = echarts.init(document.getElementById('zb5'));
        
        // 从后端API获取年龄比例数据
        fetch('/api/sanshi/age-ratio')
            .then(response => response.json())  // 将响应转换为JSON格式
            .then(result => {
                if (result.success) {
                    // 获取40-60岁人员比例，如果数据为空则默认为0
                    var middle40to60Ratio = result.data.middle_40to60_ratio || 0;
                    
                    // 配置环形图表的各项参数
                    option = {
                        // 配置提示框组件
                        tooltip: {
                            trigger: 'item',  // 触发类型：数据项图形触发
                        },
                        // 配置图表系列
                        series: [{
                            type: 'pie',  // 图表类型：饼图
                            radius: ['60%', '70%'],  // 内外半径，实现环形图效果
                            color: '#FFE345',  // 图表主色调：明黄色
                            // 配置标签
                            label: {
                                normal: {
                                    position: 'center'  // 标签位置：居中
                                }
                            },
                            // 配置数据项
                            data: [{
                                value: middle40to60Ratio,  // 数据值：40-60岁占比
                                name: '40-60岁',  // 数据名称
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: middle40to60Ratio + '%',  // 格式化显示：数值后加百分号
                                        textStyle: {
                                            fontSize: 20,  // 字体大小
                                            color: '#fff',  // 字体颜色：白色
                                        }
                                    }
                                }
                            }, {
                                // 配置环形图的背景部分
                                value: 100 - middle40to60Ratio,  // 数据值：剩余比例
                                name: '其他',  // 数据名称
                                // 配置该部分的样式
                                itemStyle: {
                                    normal: {
                                        color: 'rgba(255,255,255,.2)'  // 背景颜色：半透明白色
                                    }
                                },
                                // 配置该数据项的标签
                                label: {
                                    normal: {
                                        formatter: '40-60岁',  // 显示标题文本
                                        textStyle: {
                                            color: '#aaa',  // 字体颜色：灰色
                                            fontSize: 12    // 字体大小
                                        }
                                    }
                                }
                            }]
                        }]
                    };
                    // 使用配置项初始化图表
                    myChart.setOption(option);
                } else {
                    // 如果API返回失败，在控制台输出错误信息
                    console.error('获取数据失败:', result.error);
                }
            })
            .catch(error => {
                // 如果API请求失败，在控制台输出错误信息
                console.error('获取数据失败:', error);
            });

        // 监听窗口大小变化，在窗口调整大小时重新绘制图表以适应新的大小
        window.addEventListener("resize", function() {
            myChart.resize();
        });
    }

    // 设置所有图表的定时刷新（每60秒刷新一次）
    setInterval(echarts_1, 60000);
    setInterval(echarts_2, 60000);
    setInterval(echarts_4, 60000);
    setInterval(zb1, 60000);
    setInterval(zb2, 60000);
    setInterval(zb3, 60000);
    setInterval(zb6, 60000);
    setInterval(zb5, 60000);
    setInterval(zb4, 60000);
})