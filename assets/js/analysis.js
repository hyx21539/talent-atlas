// 分析页功能
class AnalysisPage {
    constructor() {
        this.dataManager = null;
        this.currentFilters = {};
        this.currentTalentModal = null; // 当前显示的人才详情模态框
        this.init();
        this.setupBackButtonListener();
    }

    setupBackButtonListener() {
        // 监听返回键事件，关闭人才详情弹窗
        window.addEventListener('popstate', (event) => {
            // 检查弹窗是否打开（使用全局标志或模态框引用）
            if (window.talentModalOpen || (this.currentTalentModal && this.currentTalentModal.parentNode)) {
                // 关闭模态框
                if (this.currentTalentModal && this.currentTalentModal.parentNode) {
                    document.body.removeChild(this.currentTalentModal);
                }
                this.currentTalentModal = null;
                window.talentModalOpen = false;

                // 立即补回一层历史，避免同一次返回导致退出应用
                history.pushState({ modalBuffer: true }, '', '');
            }
        });

        // 对于 Capacitor/Android，监听硬件返回键（优先级更高，可以真正阻止默认行为）
        if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
            window.Capacitor.Plugins.App.addListener('backButton', (data) => {
                if (window.talentModalOpen || (this.currentTalentModal && this.currentTalentModal.parentNode)) {
                    // 阻止默认的返回行为
                    data.canGoBack = false;
                    this.closeTalentModal(this.currentTalentModal);
                    // 立即补回一层历史，防止退出
                    history.pushState({ modalBuffer: true }, '', '');
                }
            });
        }
    }

    async init() {
        // 等待数据管理器初始化
        await this.waitForDataManager();

        this.loadData();
        this.setupEventListeners();
        await this.initCharts();

        // 隐藏加载状态，显示内容
        this.hideLoading();
    }

    async waitForDataManager() {
        let attempts = 0;
        while ((!window.dataManager || !window.dataManagerInitialized) && attempts < 100) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }

        if (window.dataManager) {
            this.dataManager = window.dataManager;
        } else {
            console.error('数据管理器初始化超时');
            throw new Error('数据管理器初始化失败');
        }
    }

    setupEventListeners() {
        // 筛选控制
        const filterSelect = document.getElementById('filterSelect');
        const applyFilter = document.getElementById('applyFilter');
        const clearFilter = document.getElementById('clearFilter');

        if (applyFilter) {
            applyFilter.addEventListener('click', () => {
                this.applyFilter();
            });
        } else {
            console.error('未找到应用筛选按钮元素');
        }

        if (clearFilter) {
            clearFilter.addEventListener('click', () => {
                this.clearFilters();
            });
        } else {
            console.error('未找到清除筛选按钮元素');
        }

        // 侧边栏控制
        this.setupSidebarListeners();
    }

    applyFilter() {
        const filterSelect = document.getElementById('filterSelect');
        if (!filterSelect) return;

        const selectedType = filterSelect.value;

        if (!selectedType) {
            // 没有筛选条件，显示地图

            this.loadData();
            return;
        }

        // 根据筛选类型显示对应的图表分析

        this.hideSidebar();
        this.showAnalysisByType(selectedType);
    }

    // 根据类型显示分析图表
    showAnalysisByType(type) {
        const allTalents = this.dataManager.getAllTalents();

        // 根据类型获取数据
        let chartData1, chartData2, title1, title2;

        switch(type) {
            case 'category':
                chartData1 = this.getCategoryData(allTalents);
                chartData2 = this.getFieldData(allTalents);
                title1 = '人才类别占比';
                title2 = '所属领域占比';
                break;
            case 'field':
                chartData1 = this.getFieldData(allTalents);
                chartData2 = this.getCategoryData(allTalents);
                title1 = '所属领域占比';
                title2 = '人才类别占比';
                break;
            case 'education':
                chartData1 = this.getEducationData(allTalents);
                chartData2 = this.getAgeGroupData(allTalents);
                title1 = '学历学位占比';
                title2 = '年龄段占比';
                break;
            case 'ageGroup':
                chartData1 = this.getAgeGroupData(allTalents);
                chartData2 = this.getEducationData(allTalents);
                title1 = '年龄段占比';
                title2 = '学历学位占比';
                break;
            case 'province':
                chartData1 = this.getProvinceData(allTalents);
                chartData2 = this.getCategoryData(allTalents);
                title1 = '省份分布占比';
                title2 = '人才类别占比';
                break;
        }

        // 显示图表分析
        if (!zh) {
            title1 = {category:'Category', field:'Field', education:'Education', ageGroup:'Age group', province:'Province'}[type];
            chartData1 = chartData1.map(item => ({...item, name:region(item.name).replace('60岁以上','60+').replace('岁','')}));
        }
        this.showChartAnalysisByType(chartData1, chartData2, title1, title2);

        // 更新统计
        this.updateStatistics(allTalents);

        // 更新筛选后数量
        const filteredCount = document.getElementById('filteredCount');
        if (filteredCount) {
            filteredCount.textContent = allTalents.length;
        }
    }

    // 显示指定类型的图表分析
    showChartAnalysisByType(chartData1, chartData2, title1, title2) {
        const mapContainer = document.querySelector('.map-container');
        if (mapContainer) {
            mapContainer.style.display = 'block';

            // 隐藏地图元素
            const mapElement = document.getElementById('chinaMap');
            if (mapElement) {
                mapElement.style.display = 'none';
            }

            // 隐藏地图图例
            const mapLegend = document.getElementById('mapLegend');
            if (mapLegend) {
                mapLegend.style.display = 'none';
            }
        } else {
            console.error('未找到地图容器');
        }

        // 创建图表容器

        this.createChartContainers();

        // 只显示一个饼状图（根据筛选类型）

        this.showPieChart('categoryChart', chartData1, title1);

        // 显示柱状图（使用第一个数据）

        this.showBarChart('provinceChart', chartData1, t(title1 + '统计', 'Profiles by ' + title1.toLowerCase()));
    }

    getUniqueValuesForType(type, talents) {
        const values = new Set();

        talents.forEach(talent => {
            let value = '';
            switch(type) {
                case 'category':
                    value = talent.category || '';
                    break;
                case 'field':
                    value = talent.field || '';
                    break;
                case 'education':
                    value = talent.education || '';
                    break;
                case 'ageGroup':
                    value = this.getAgeGroup(talent.birthDate);
                    break;
                case 'province':
                    value = this.extractProvinceData(talent.city || '');
                    break;
            }

            if (value && value.trim()) {
                values.add(value);
            }
        });

        return Array.from(values).sort();
    }

    getAgeGroup(birthDate) {
        if (!birthDate) return '';

        const year = parseInt(birthDate.split('.')[0] || birthDate.split('-')[0]);
        if (isNaN(year)) return '';

        const age = new Date().getFullYear() - year;

        if (age <= 30) return '20-30岁';
        if (age <= 40) return '31-40岁';
        if (age <= 50) return '41-50岁';
        if (age <= 60) return '51-60岁';
        return '60岁以上';
    }

    extractProvince(city) {
        if (!city) return '';

        const provinces = [
            '北京', '上海', '天津', '重庆', '河北', '山西', '辽宁', '吉林', '黑龙江',
            '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南',
            '广东', '广西', '海南', '四川', '贵州', '云南', '西藏', '陕西', '甘肃',
            '青海', '宁夏', '新疆', '内蒙古'
        ];

        for (const province of provinces) {
            if (city.includes(province)) {
                return province;
            }
        }

        return city;
    }

    // 加载数据
    loadData() {
        const talents = this.dataManager.getAllTalents();
        const count = document.getElementById('filteredCount');
        if (count) count.textContent = talents.length;
        this.updateStatistics(talents);
        this.updateCharts(talents);
    }

    // 更新统计数据
    updateStatistics(talents) {
        const stats = this.dataManager.getStatistics(talents);

        this.updateStatNumber('totalTalents', stats.total);
        this.updateStatNumber('maleTalents', stats.male);
        this.updateStatNumber('femaleTalents', stats.female);

        // 显示统计容器
        this.hideLoading();
    }

    // 隐藏加载状态
    hideLoading() {
        const loadingEl = document.getElementById('loadingStats');
        const statsEl = document.getElementById('statsContainer');

        if (loadingEl) {
            loadingEl.style.display = 'none';
        }
        if (statsEl) {
            statsEl.style.display = 'flex';
        }
    }

    // 更新统计数字
    updateStatNumber(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            this.animateNumber(element, 0, value, 1000);
        }
    }

    // 数字动画
    animateNumber(element, start, end, duration) {
        const startTime = performance.now();
        const step = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const current = Math.floor(start + (end - start) * progress);
            element.textContent = current.toLocaleString('zh-CN');

            if (progress < 1) {
                requestAnimationFrame(step);
            }
        };

        requestAnimationFrame(step);
    }

    // 初始化图表
    async initCharts() {
        const talents = this.dataManager.getAllTalents();

        // 直接初始化地图，不使用ChartManager
        await this.initChinaMapDirectly('chinaMap', talents);
    }

    async initChinaMapDirectly(containerId, data) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error('地图容器未找到:', containerId);
            return;
        }

        try {
            // 初始化ECharts
            const chart = echarts.init(container);

            // 加载地图数据
            await this.loadChinaGeoData();

            echarts.registerMap('china', this.geoJson);
            this.updateMapDirectly(chart, data);

            // 保存chart实例
            this.chart = chart;
            const observer = new ResizeObserver(entries => {
                for (const {target} of entries) {
                    if (target.clientWidth && target.clientHeight) echarts.getInstanceByDom(target)?.resize();
                }
            });
            observer.observe(container);
            this.resizeObserver = observer;
        } catch (error) {
            console.error('地图初始化失败:', error);
            container.textContent = t('地图初始化失败','Could not load the map. Please reload the page.');
        }
    }

    updateMapDirectly(chart, data) {
        if (!chart || !this.geoJson) {
            console.warn('地图或数据不可用');
            return;
        }

        // 按省份聚合数据，同时收集大学信息
        const provinceMap = {};
        data.forEach(talent => {
            // 优先使用学校信息推断省份，其次使用城市信息
            let province = '';
            const school = talent.schoolCN || talent.school || '';
            const city = talent.city || '';

            if (school) {
                province = this.guessProvinceFromSchoolData(school);
            }
            if (!province && city) {
                province = this.extractProvinceData(city);
            }

            if (province) {
                if (!provinceMap[province]) {
                    provinceMap[province] = { value: 0, universities: new Set() };
                }
                provinceMap[province].value += 1;

                // 收集大学信息
                if (school) {
                    const schoolName = this.extractSchoolNameData(talent.school);
                    if (schoolName) {
                        provinceMap[province].universities.add(schoolName);
                    }
                }
            }
        });

        // 生成地图数据
        const seriesData = this.geoJson.features.map(f => {
            const name = f.properties.name;
            const agg = provinceMap[name] || { value: 0, universities: new Set() };
            return {
                name,
                value: agg.value,
                universities: Array.from(agg.universities).slice(0, 10)
            };
        });

        const maxValue = Math.max(1, ...seriesData.map(d => d.value || 0));

        const option = {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'item',
                confine: true,
                formatter: (params) => {
                    const unis = (params.data?.universities || []).slice(0, 6);
                    const lines = unis.length ? unis.map(n => '· ' + n).join('<br/>') : t('暂无数据','No profiles');
                    return `<div style="min-width: 220px">
                        <strong>${region(params.name)}</strong><br/>
                        ${t('人才数量：','Profiles · ')}${params.data?.value || 0}<br/>
                        ${lines}<br/>
                        <span style="color: #9fb2d9">${t('点击省份可打开检索','Select a province to see profiles')}</span>
                    </div>`;
                }
            },
            visualMap: {
                type: 'continuous',
                min: 0,
                max: maxValue,
                right: 16,
                bottom: 16,
                text: [t('多','High'), t('少','Low')],
                inRange: { color: ['#2e7bd1', '#42c2ff', '#a0f1ff'] },
                textStyle: { color: '#fff' },
                calculable: true
            },
            geo: {
                map: 'china',
                roam: true,
                zoom: 1.05,
                label: { show: false, formatter: params => region(params.name) },
                itemStyle: {
                    borderColor: '#3aa0ff',
                    borderWidth: 0.6,
                    areaColor: '#143657'
                },
                emphasis: {
                    label: {
                        show: true,
                        formatter: params => region(params.name),
                        color: '#fff',
                        fontWeight: 'bold'
                    },
                    itemStyle: {
                        areaColor: '#46e1ff',
                        borderColor: '#fff',
                        borderWidth: 1.2,
                        shadowBlur: 30,
                        shadowColor: 'rgba(0,0,0,.45)'
                    }
                }
            },
            series: [{
                type: 'map',
                map: 'china',
                geoIndex: 0,
                data: seriesData
            }]
        };

        chart.setOption(option, true);

        // 添加点击事件
        chart.off('click'); // 移除之前的事件监听器
        chart.on('click', (params) => {
            if (params.name) this.showSidebar(params.name);
        });
    }

    // 根据学校名称推断省份
    guessProvinceFromSchoolData(schoolMajor) {
        if (!schoolMajor) return '';

        // 学校到省份的映射表
        const schoolProvMap = {
            '清华大学': '北京市', '北京大学': '北京市', '中国人民大学': '北京市', '北京航空航天大学': '北京市', '北京理工大学': '北京市', '中国农业大学': '北京市',
            '复旦大学': '上海市', '同济大学': '上海市', '上海交通大学': '上海市',
            '南京大学': '江苏省', '东南大学': '江苏省', '中国药科大学': '江苏省',
            '浙江大学': '浙江省',
            '厦门大学': '福建省',
            '山东大学': '山东省', '中国海洋大学': '山东省', '中国石油大学（华东）': '山东省', '青岛大学': '山东省', '青岛科技大学': '山东省', '青岛理工大学': '山东省',
            '中国地质大学（武汉）': '湖北省', '武汉大学': '湖北省', '华中科技大学': '湖北省',
            '中山大学': '广东省', '华南理工大学': '广东省',
            '扬州大学': '江苏省', '山东农业大学': '山东省'
        };

        // 直接匹配
        for (const [school, province] of Object.entries(schoolProvMap)) {
            if (schoolMajor.includes(school)) {
                return province;
            }
        }

        // 模糊匹配
        for (const [school, province] of Object.entries(schoolProvMap)) {
            if (school.includes(schoolMajor) || schoolMajor.includes(school)) {
                return province;
            }
        }

        return '';
    }

    // 提取学校名称
    extractSchoolNameData(schoolMajor) {
        if (!schoolMajor) return '';

        // 移除专业信息，只保留学校名称
        const cleanSchool = schoolMajor.split('专业')[0].split('学院')[0].split('系')[0].trim();
        return cleanSchool;
    }

    // 提取省份信息
    extractProvinceData(city) {
        if (!city) return '';

        // 省份映射表，包含常见的城市到省份的映射
        const provinceMap = {
            '北京': '北京市',
            '上海': '上海市',
            '天津': '天津市',
            '重庆': '重庆市',
            '石家庄': '河北', '唐山': '河北', '秦皇岛': '河北', '邯郸': '河北', '邢台': '河北', '保定': '河北', '张家口': '河北', '承德': '河北', '沧州': '河北', '廊坊': '河北', '衡水': '河北',
            '太原': '山西', '大同': '山西', '阳泉': '山西', '长治': '山西', '晋城': '山西', '朔州': '山西', '晋中': '山西', '运城': '山西', '忻州': '山西', '临汾': '山西', '吕梁': '山西',
            '呼和浩特': '内蒙古', '包头': '内蒙古', '乌海': '内蒙古', '赤峰': '内蒙古', '通辽': '内蒙古', '鄂尔多斯': '内蒙古', '呼伦贝尔': '内蒙古', '巴彦淖尔': '内蒙古', '乌兰察布': '内蒙古',
            '沈阳': '辽宁', '大连': '辽宁', '鞍山': '辽宁', '抚顺': '辽宁', '本溪': '辽宁', '丹东': '辽宁', '锦州': '辽宁', '营口': '辽宁', '阜新': '辽宁', '辽阳': '辽宁', '盘锦': '辽宁', '铁岭': '辽宁', '朝阳': '辽宁', '葫芦岛': '辽宁',
            '长春': '吉林', '吉林': '吉林', '四平': '吉林', '辽源': '吉林', '通化': '吉林', '白山': '吉林', '松原': '吉林', '白城': '吉林',
            '哈尔滨': '黑龙江', '齐齐哈尔': '黑龙江', '鸡西': '黑龙江', '鹤岗': '黑龙江', '双鸭山': '黑龙江', '大庆': '黑龙江', '伊春': '黑龙江', '佳木斯': '黑龙江', '七台河': '黑龙江', '牡丹江': '黑龙江', '黑河': '黑龙江', '绥化': '黑龙江',
            '南京': '江苏省', '无锡': '江苏省', '徐州': '江苏省', '常州': '江苏省', '苏州': '江苏省', '南通': '江苏省', '连云港': '江苏省', '淮安': '江苏省', '盐城': '江苏省', '扬州': '江苏省', '镇江': '江苏省', '泰州': '江苏省', '宿迁': '江苏省',
            '杭州': '浙江', '宁波': '浙江', '温州': '浙江', '嘉兴': '浙江', '湖州': '浙江', '绍兴': '浙江', '金华': '浙江', '衢州': '浙江', '舟山': '浙江', '台州': '浙江', '丽水': '浙江',
            '合肥': '安徽', '芜湖': '安徽', '蚌埠': '安徽', '淮南': '安徽', '马鞍山': '安徽', '淮北': '安徽', '铜陵': '安徽', '安庆': '安徽', '黄山': '安徽', '滁州': '安徽', '阜阳': '安徽', '宿州': '安徽', '六安': '安徽', '亳州': '安徽', '池州': '安徽', '宣城': '安徽',
            '福州': '福建', '厦门': '福建', '莆田': '福建', '三明': '福建', '泉州': '福建', '漳州': '福建', '南平': '福建', '龙岩': '福建', '宁德': '福建',
            '南昌': '江西', '景德镇': '江西', '萍乡': '江西', '九江': '江西', '新余': '江西', '鹰潭': '江西', '赣州': '江西', '吉安': '江西', '宜春': '江西', '抚州': '江西', '上饶': '江西',
            '济南': '山东', '青岛': '山东', '淄博': '山东', '枣庄': '山东', '东营': '山东', '烟台': '山东', '潍坊': '山东', '济宁': '山东', '泰安': '山东', '威海': '山东', '日照': '山东', '临沂': '山东', '德州': '山东', '聊城': '山东', '滨州': '山东', '菏泽': '山东',
            '郑州': '河南', '开封': '河南', '洛阳': '河南', '平顶山': '河南', '安阳': '河南', '鹤壁': '河南', '新乡': '河南', '焦作': '河南', '濮阳': '河南', '许昌': '河南', '漯河': '河南', '三门峡': '河南', '南阳': '河南', '商丘': '河南', '信阳': '河南', '周口': '河南', '驻马店': '河南',
            '武汉': '湖北', '黄石': '湖北', '十堰': '湖北', '宜昌': '湖北', '襄阳': '湖北', '鄂州': '湖北', '荆门': '湖北', '孝感': '湖北', '荆州': '湖北', '黄冈': '湖北', '咸宁': '湖北', '随州': '湖北',
            '长沙': '湖南', '株洲': '湖南', '湘潭': '湖南', '衡阳': '湖南', '邵阳': '湖南', '岳阳': '湖南', '常德': '湖南', '张家界': '湖南', '益阳': '湖南', '郴州': '湖南', '永州': '湖南', '怀化': '湖南', '娄底': '湖南',
            '广州': '广东', '韶关': '广东', '深圳': '广东', '珠海': '广东', '汕头': '广东', '佛山': '广东', '江门': '广东', '湛江': '广东', '茂名': '广东', '肇庆': '广东', '惠州': '广东', '梅州': '广东', '汕尾': '广东', '河源': '广东', '阳江': '广东', '清远': '广东', '东莞': '广东', '中山': '广东', '潮州': '广东', '揭阳': '广东', '云浮': '广东',
            '南宁': '广西', '柳州': '广西', '桂林': '广西', '梧州': '广西', '北海': '广西', '防城港': '广西', '钦州': '广西', '贵港': '广西', '玉林': '广西', '百色': '广西', '贺州': '广西', '河池': '广西', '来宾': '广西', '崇左': '广西',
            '海口': '海南', '三亚': '海南', '三沙': '海南', '儋州': '海南',
            '成都': '四川', '自贡': '四川', '攀枝花': '四川', '泸州': '四川', '德阳': '四川', '绵阳': '四川', '广元': '四川', '遂宁': '四川', '内江': '四川', '乐山': '四川', '南充': '四川', '眉山': '四川', '宜宾': '四川', '广安': '四川', '达州': '四川', '雅安': '四川', '巴中': '四川', '资阳': '四川',
            '贵阳': '贵州', '六盘水': '贵州', '遵义': '贵州', '安顺': '贵州', '毕节': '贵州', '铜仁': '贵州',
            '昆明': '云南', '曲靖': '云南', '玉溪': '云南', '保山': '云南', '昭通': '云南', '丽江': '云南', '普洱': '云南', '临沧': '云南',
            '拉萨': '西藏', '昌都': '西藏', '山南': '西藏', '日喀则': '西藏', '那曲': '西藏', '阿里': '西藏', '林芝': '西藏',
            '西安': '陕西', '铜川': '陕西', '宝鸡': '陕西', '咸阳': '陕西', '渭南': '陕西', '延安': '陕西', '汉中': '陕西', '榆林': '陕西', '安康': '陕西', '商洛': '陕西',
            '兰州': '甘肃', '嘉峪关': '甘肃', '金昌': '甘肃', '白银': '甘肃', '天水': '甘肃', '武威': '甘肃', '张掖': '甘肃', '平凉': '甘肃', '酒泉': '甘肃', '庆阳': '甘肃', '定西': '甘肃', '陇南': '甘肃',
            '西宁': '青海', '海东': '青海',
            '银川': '宁夏', '石嘴山': '宁夏', '吴忠': '宁夏', '固原': '宁夏', '中卫': '宁夏',
            '乌鲁木齐': '新疆', '克拉玛依': '新疆'
        };

        // 直接查找城市
        if (provinceMap[city]) {
            return provinceMap[city];
        }

        // 模糊匹配
        for (const [cityName, province] of Object.entries(provinceMap)) {
            if (city.includes(cityName) || cityName.includes(city)) {
                return province;
            }
        }

        // 如果都没匹配到，返回原城市名
        return city;
    }

    // 加载中国地图数据
    async loadChinaGeoData() {
        const binary = atob(window.CHINA_GEOJSON_BASE64);
        const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
        this.geoJson = JSON.parse(new TextDecoder('utf-8').decode(bytes));
        if (!this.geoJson?.features?.length) throw Error('Missing map features');

    }

    // 获取地图数据
    getMapData(talents) {
        const provinceMap = {};

        talents.forEach(talent => {
            const province = this.getProvinceFromCity(talent.city) || '未知';
            provinceMap[province] = (provinceMap[province] || 0) + 1;
        });

        return Object.entries(provinceMap).map(([name, value]) => ({
            name,
            value
        }));
    }

    // 从城市获取省份
    getProvinceFromCity(city) {
        if (!city) return '';

        const provinces = ['北京', '上海', '天津', '重庆', '河北', '山西', '辽宁', '吉林', '黑龙江', '江苏', '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西', '海南', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '内蒙古'];

        for (const province of provinces) {
            if (city.includes(province)) {
                return province;
            }
        }

        return '';
    }

    // 应用筛选
    applyFilters() {
        const filterType = document.getElementById('filterType');
        const filterValue = document.getElementById('filterValue');

        if (!filterType || !filterValue) return;

        const type = filterType.value;
        const value = filterValue.value;

        let filteredTalents = this.dataManager.getAllTalents();

        if (type && value) {
            filteredTalents = this.filterTalentsByType(type, value, filteredTalents);
        }

        this.updateStatistics(filteredTalents);
        this.updateCharts(filteredTalents);

        // 更新筛选后数量
        const filteredCount = document.getElementById('filteredCount');
        if (filteredCount) {
            filteredCount.textContent = filteredTalents.length;
        }
    }

    filterTalentsByType(type, value, talents) {
        return talents.filter(talent => {
            switch(type) {
                case 'category':
                    return (talent.category || '').includes(value);
                case 'field':
                    return (talent.field || '').includes(value);
                case 'education':
                    return (talent.education || '').includes(value);
                case 'ageGroup':
                    return this.getAgeGroup(talent.birthDate) === value;
                case 'province':
                    return this.extractProvinceData(talent.city || '') === value;
                default:
                    return true;
            }
        });
    }

    // 清除筛选
    clearFilters() {
        const filterSelect = document.getElementById('filterSelect');

        if (filterSelect) {
            filterSelect.value = '';
        }

        this.hideSidebar();
        // 清除筛选后显示地图
        const mapContainer = document.querySelector('.map-container');
        if (mapContainer) {
            mapContainer.style.display = 'block';
            // 清除图表容器
            const chartAnalysis = mapContainer.querySelector('.chart-analysis');
            if (chartAnalysis) {
                chartAnalysis.querySelectorAll('[id]').forEach(node => {
                    this.resizeObserver?.unobserve(node);
                    echarts.getInstanceByDom(node)?.dispose();
                });
                chartAnalysis.remove();
            }
        }

        this.loadData();
    }

    // 更新图表
    updateCharts(talents) {
        // 默认显示地图
        this.showMapView(talents);
    }

    // 显示地图视图
    showMapView(talents) {
        const mapContainer = document.querySelector('.map-container');
        if (mapContainer) {
            mapContainer.style.display = 'block';

            // 显示地图元素
            const mapElement = document.getElementById('chinaMap');
            if (mapElement) {
                mapElement.style.display = 'block';
            }

            // 显示地图图例
            const mapLegend = document.getElementById('mapLegend');
            if (mapLegend) {
                mapLegend.style.display = 'block';
            }

            // 清除图表容器
            const chartAnalysis = mapContainer.querySelector('.chart-analysis');
            if (chartAnalysis) {
                chartAnalysis.querySelectorAll('[id]').forEach(node => {
                    this.resizeObserver?.unobserve(node);
                    echarts.getInstanceByDom(node)?.dispose();
                });
                chartAnalysis.remove();
            }
        }

        // 更新地图
        if (this.chart) {
            this.updateMapDirectly(this.chart, talents);
        }
    }

    // 显示图表分析视图
    showChartAnalysis(talents) {
        const mapContainer = document.querySelector('.map-container');
        if (mapContainer) {
            mapContainer.style.display = 'none';
        }

        // 创建图表容器
        this.createChartContainers();

        // 生成图表数据
        const categoryData = this.getCategoryData(talents);
        const fieldData = this.getFieldData(talents);
        const provinceData = this.getProvinceData(talents);

        // 显示饼状图
        this.showPieChart('categoryChart', categoryData, '人才类别占比');
        this.showPieChart('fieldChart', fieldData, '所属领域占比');

        // 显示柱状图
        this.showBarChart('provinceChart', provinceData, '人才数量统计');
    }

    // 创建图表容器
    createChartContainers() {
        const mapContainer = document.querySelector('.map-container');
        if (!mapContainer) {
            console.error('未找到地图容器，无法创建图表容器');
            return;
        }

        // 如果图表容器已存在，先清除
        const existingCharts = mapContainer.querySelector('.chart-analysis');
        if (existingCharts) {
            existingCharts.querySelectorAll('[id]').forEach(node => {
                    this.resizeObserver?.unobserve(node);
                    echarts.getInstanceByDom(node)?.dispose();
                });
            existingCharts.remove();
        }

        // 创建新的图表容器
        const chartContainer = document.createElement('div');
        chartContainer.className = 'chart-analysis';
        chartContainer.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 20px;
            padding: 20px;
            background: #0b1220;
            height: 100%;
            overflow-y: auto;
        `;

        // 饼状图容器
        const pieChart = document.createElement('div');
        pieChart.id = 'categoryChart';
        pieChart.style.cssText = `
            height: 400px;
            background: rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            border: 1px solid #23304a;
            margin-bottom: 20px;
        `;

        // 柱状图容器
        const barChart = document.createElement('div');
        barChart.id = 'provinceChart';
        barChart.style.cssText = `
            height: 500px;
            background: rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            border: 1px solid #23304a;
        `;

        chartContainer.appendChild(pieChart);
        chartContainer.appendChild(barChart);
        mapContainer.appendChild(chartContainer);
        this.resizeObserver?.observe(pieChart);
        this.resizeObserver?.observe(barChart);
    }

    // 显示饼状图
    showPieChart(containerId, data, title) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`未找到饼状图容器: ${containerId}`);
            return;
        }

        const chart = echarts.init(container);
        const option = {
            title: {
                text: title,
                left: 'center',
                top: 10,
                textStyle: {
                    color: '#e7eefc',
                    fontSize: 16
                }
            },
            tooltip: {
                trigger: 'item',
                formatter: '{a} <br/>{b}: {c} ({d}%)'
            },
            legend: {
                type: 'scroll',
                orient: 'horizontal',
                top: 48,
                left: 'center',
                textStyle: {
                    color: '#e7eefc'
                },
                itemWidth: 14,
                itemHeight: 10,
                pageIconColor: '#49d1ff',
                pageIconInactiveColor: '#4c5b7d',
                pageTextStyle: {
                    color: '#e7eefc'
                }
            },
            series: [{
                name: title,
                type: 'pie',
                radius: ['40%', '70%'],
                center: ['50%', '65%'],
                avoidLabelOverlap: false,
                itemStyle: {
                    borderRadius: 10,
                    borderColor: '#fff',
                    borderWidth: 2
                },
                label: {
                    show: false,
                    position: 'center'
                },
                emphasis: {
                    label: {
                        show: true,
                        fontSize: '18',
                        fontWeight: 'bold'
                    }
                },
                labelLine: {
                    show: false
                },
                data: data
            }]
        };

        chart.setOption(option);

        // 保存图表实例
        this[`${containerId}Chart`] = chart;
    }

    // 显示柱状图
    showBarChart(containerId, data, title) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`未找到柱状图容器: ${containerId}`);
            return;
        }

        const chart = echarts.init(container);
        const option = {
            title: {
                text: title,
                left: 'center',
                textStyle: {
                    color: '#e7eefc',
                    fontSize: 16
                }
            },
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                }
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                containLabel: true
            },
            xAxis: {
                type: 'category',
                data: data.map(item => item.name),
                axisLabel: {
                    color: '#e7eefc',
                    rotate: 45
                }
            },
            yAxis: {
                type: 'value',
                axisLabel: {
                    color: '#e7eefc'
                }
            },
            series: [{
                name: t('人才数量','Profiles'),
                type: 'bar',
                data: data.map(item => item.value),
                itemStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#49d1ff' },
                        { offset: 1, color: '#2e7bd1' }
                    ])
                }
            }]
        };

        chart.setOption(option);

        // 保存图表实例
        this[`${containerId}Chart`] = chart;
    }

    // 获取人才类别数据
    getCategoryData(talents) {
        const categoryMap = {};
        talents.forEach(talent => {
            const category = talent.category || '未分类';
            categoryMap[category] = (categoryMap[category] || 0) + 1;
        });

        return Object.entries(categoryMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }

    // 获取所属领域数据
    getFieldData(talents) {
        const fieldMap = {};
        talents.forEach(talent => {
            const field = talent.field || '未分类';
            fieldMap[field] = (fieldMap[field] || 0) + 1;
        });

        return Object.entries(fieldMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }

    // 获取省份数据
    getProvinceData(talents) {
        const provinceMap = {};
        talents.forEach(talent => {
            let province = '';
            const school = talent.schoolCN || talent.school || '';
            const city = talent.city || '';

            if (school) {
                province = this.guessProvinceFromSchoolData(school);
            }
            if (!province && city) {
                province = this.extractProvinceData(city);
            }

            if (province) {
                provinceMap[province] = (provinceMap[province] || 0) + 1;
            }
        });

        return Object.entries(provinceMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 20); // 只显示前20个省份
    }

    // 获取学历学位数据
    getEducationData(talents) {
        const educationMap = {};
        talents.forEach(talent => {
            const education = talent.education || '未分类';
            educationMap[education] = (educationMap[education] || 0) + 1;
        });

        return Object.entries(educationMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }

    // 获取年龄段数据
    getAgeGroupData(talents) {
        const ageGroupMap = {};
        talents.forEach(talent => {
            const ageGroup = this.getAgeGroup(talent.birthDate) || '未知';
            ageGroupMap[ageGroup] = (ageGroupMap[ageGroup] || 0) + 1;
        });

        return Object.entries(ageGroupMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }

    // 显示消息
    showMessage(message, type = 'info') {
        const messageEl = document.createElement('div');
        messageEl.className = `message message-${type}`;
        messageEl.textContent = message;

        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 6px;
            color: white;
            font-size: 14px;
            z-index: 9999;
            max-width: 300px;
            word-wrap: break-word;
        `;

        switch(type) {
            case 'success':
                messageEl.style.background = '#28a745';
                break;
            case 'error':
                messageEl.style.background = '#dc3545';
                break;
            case 'warning':
                messageEl.style.background = '#ffc107';
                messageEl.style.color = '#333';
                break;
            default:
                messageEl.style.background = '#49d1ff';
        }

        document.body.appendChild(messageEl);

        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.parentNode.removeChild(messageEl);
            }
        }, 3000);
    }

    // 侧边栏相关方法
    setupSidebarListeners() {
        const closeSidebar = document.getElementById('closeSidebar');
        const searchBtn = document.getElementById('searchBtn');
        const talentSearch = document.getElementById('talentSearch');

        if (closeSidebar) {
            closeSidebar.addEventListener('click', () => {
                this.hideSidebar();
            });
        }

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.performSearch();
            });
        }

        if (talentSearch) {
            talentSearch.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.performSearch();
                }
            });
        }
    }

    showSidebar(provinceName = '') {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        // 显示侧边栏
        sidebar.classList.add('show');

        // 隐藏并禁用所有地图tooltip，避免遮挡侧边栏
        // 处理主地图实例
        if (this.chart) {
            // 隐藏当前显示的tooltip
            this.chart.dispatchAction({
                type: 'hideTip'
            });
            // 禁用tooltip显示
            this.chart.setOption({
                tooltip: {
                    show: false
                }
            }, false);
        }

        // 处理所有ECharts实例（包括可能存在的其他地图）
        if (window.echarts && window.echarts.getInstanceByDom) {
            const mapContainer = document.getElementById('map');
            if (mapContainer) {
                const chartInstance = window.echarts.getInstanceByDom(mapContainer);
                if (chartInstance && chartInstance !== this.chart) {
                    chartInstance.dispatchAction({ type: 'hideTip' });
                    chartInstance.setOption({
                        tooltip: { show: false }
                    }, false);
                }
            }
        }

        // 更新标题
        const sidebarTitle = sidebar.querySelector('h3');
        if (sidebarTitle) {
            sidebarTitle.textContent = t('人才搜索','Find people');
        }

        // 如果有省份名称，自动搜索该省份的人才
        if (provinceName) {
            const searchInput = document.getElementById('talentSearch');
            if (searchInput) {
                searchInput.value = region(provinceName);
            }
            this.performSearch();
        } else {
            // 显示默认提示
            this.showSearchResults([]);
        }
    }

    hideSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.remove('show');
        }

        // 恢复所有地图tooltip显示
        // 恢复主地图实例
        if (this.chart) {
            this.chart.setOption({
                tooltip: {
                    show: true,
                    trigger: 'item',
                    confine: true,
                    formatter: (params) => {
                        const unis = (params.data?.universities || []).slice(0, 6);
                        const lines = unis.length ? unis.map(n => '· ' + n).join('<br/>') : t('暂无数据','No profiles');
                        return `<div style="min-width: 220px">
                            <strong>${region(params.name)}</strong><br/>
                            ${t('人才数量：','Profiles · ')}${params.data?.value || 0}<br/>
                            ${lines}<br/>
                            <span style="color: #9fb2d9">${t('点击省份可打开检索','Select a province to see profiles')}</span>
                        </div>`;
                    }
                }
            }, false);
        }

        // 恢复其他地图实例
        if (window.echarts && window.echarts.getInstanceByDom) {
            const mapContainer = document.getElementById('map');
            if (mapContainer) {
                const chartInstance = window.echarts.getInstanceByDom(mapContainer);
                if (chartInstance && chartInstance !== this.chart) {
                    chartInstance.setOption({
                        tooltip: {
                            show: true,
                            trigger: 'item',
                            confine: true,
                            formatter: (params) => {
                                const unis = (params.data?.universities || []).slice(0, 6);
                                const lines = unis.length ? unis.map(n => '· ' + n).join('<br/>') : t('暂无数据','No profiles');
                                return `<div style="min-width: 220px">
                                    <strong>${region(params.name)}</strong><br/>
                                    ${t('人才数量：','Profiles · ')}${params.data?.value || 0}<br/>
                                    ${lines}<br/>
                                    <span style="color: #9fb2d9">${t('点击省份可打开检索','Select a province to see profiles')}</span>
                                </div>`;
                            }
                        }
                    }, false);
                }
            }
        }
    }

    performSearch() {
        const searchInput = document.getElementById('talentSearch');
        if (!searchInput) return;

        const keyword = searchInput.value.trim();
        if (!keyword) {
            this.showSearchResults([]);
            return;
        }

        // 获取所有人才数据
        const allTalents = this.dataManager.getAllTalents();

        // 执行搜索
        const results = this.searchTalents(allTalents, keyword);

        // 显示结果
        this.showSearchResults(results);
    }

    searchTalents(talents, keyword) {
        const keywordLower = keyword.toLowerCase().trim();
        const key = Object.keys(provinces).find(name => region(name).toLowerCase() === keywordLower);
        if (key) {
            return talents.filter(person =>
                (this.guessProvinceFromSchoolData(person.schoolCN) || this.extractProvinceData(person.city)) === key);
        }

        // 同义词映射
        const synonyms = {
            '博士': ['博士研究生', 'phd', 'doctor'],
            '硕士': ['硕士研究生', 'master'],
            '本科': ['学士', 'bachelor', '大学'],
            '教授': ['professor', '导师', '老师'],
            '副教授': ['associate professor'],
            '讲师': ['lecturer'],
            '研究员': ['researcher'],
            '工程师': ['engineer'],
            '医生': ['doctor', '医师'],
            '教师': ['teacher', '老师'],
            '大学': ['高校', '学院', '学校'],
            '公司': ['企业', '集团', '有限公司'],
            '医院': ['医疗', '医学'],
            '政府': ['机关', '部门', '局'],
            '北京': ['beijing', '首都'],
            '上海': ['shanghai'],
            '广州': ['guangzhou'],
            '深圳': ['shenzhen'],
            '杭州': ['hangzhou'],
            '南京': ['nanjing'],
            '武汉': ['wuhan'],
            '成都': ['chengdu'],
            '西安': ['xian'],
            '天津': ['tianjin'],
            '重庆': ['chongqing'],
            '苏州': ['suzhou'],
            '青岛': ['qingdao'],
            '大连': ['dalian'],
            '厦门': ['xiamen'],
            '宁波': ['ningbo'],
            '无锡': ['wuxi'],
            '长沙': ['changsha'],
            '郑州': ['zhengzhou'],
            '济南': ['jinan'],
            '福州': ['fuzhou'],
            '合肥': ['hefei'],
            '石家庄': ['shijiazhuang'],
            '太原': ['taiyuan'],
            '呼和浩特': ['hohhot'],
            '沈阳': ['shenyang'],
            '长春': ['changchun'],
            '哈尔滨': ['harbin'],
            '南昌': ['nanchang'],
            '贵阳': ['guiyang'],
            '昆明': ['kunming'],
            '兰州': ['lanzhou'],
            '西宁': ['xining'],
            '银川': ['yinchuan'],
            '乌鲁木齐': ['urumqi'],
            '拉萨': ['lhasa'],
            '海口': ['haikou'],
            '南宁': ['nanning']
        };

        // 生成搜索词列表（包含同义词）
        const searchTerms = [keywordLower];
        if (synonyms[keywordLower]) {
            searchTerms.push(...synonyms[keywordLower]);
        }

        // 反向查找：如果关键词是某个同义词，也添加主词
        for (const [main, aliases] of Object.entries(synonyms)) {
            if (aliases.includes(keywordLower)) {
                searchTerms.push(main);
            }
        }

        const results = talents.filter(talent => {
            // 搜索字段：所有可能包含信息的字段
            const searchFields = [
                talent.name || '',
                talent.workplace || '',
                talent.city || '',
                region(this.guessProvinceFromSchoolData(talent.schoolCN)),
                talent.school || '',
                talent.major || '',
                talent.field || '',
                talent.category || '',
                talent.education || '',
                talent.honors || '',
                talent.achievements || '',
                talent.address || '',
                talent.highSchool || '',
                talent.relativeWorkplace || '',
                talent.relativeAddress || '',
                talent.district || ''
            ];

            // 多种匹配策略
            const hasMatch = searchTerms.some(searchTerm => {
                return searchFields.some(field => {
                    const fieldLower = field.toLowerCase();

                    // 1. 完全包含匹配
                    if (fieldLower.includes(searchTerm)) {
                        return true;
                    }

                    // 2. 分词匹配（针对中文）
                    if (this.containsChinese(searchTerm)) {
                        const fieldChars = Array.from(fieldLower);
                        const searchChars = Array.from(searchTerm);

                        // 检查是否包含所有搜索字符
                        const hasAllChars = searchChars.every(char => fieldChars.includes(char));
                        if (hasAllChars && searchChars.length >= 2) {
                            return true;
                        }
                    }

                    // 3. 拼音首字母匹配（简单实现）
                    if (this.isPinyinMatch(searchTerm, field)) {
                        return true;
                    }

                    return false;
                });
            });

            return hasMatch;
        });

        return results;
    }

    // 检查是否包含中文字符
    containsChinese(str) {
        return /[\u4e00-\u9fa5]/.test(str);
    }

    // 简单的拼音首字母匹配
    isPinyinMatch(searchTerm, field) {
        if (!this.containsChinese(searchTerm) || !this.containsChinese(field)) {
            return false;
        }

        // 简单的拼音首字母映射
        const pinyinMap = {
            'b': ['北', '比', '博', '部', '本'],
            's': ['上', '山', '深', '苏', '四', '硕', '生'],
            'g': ['广', '国', '工', '高', '公'],
            's': ['深', '苏', '四', '硕', '生'],
            'h': ['海', '杭', '华', '河', '湖'],
            'n': ['南', '宁', '内'],
            'w': ['武', '无', '外'],
            'c': ['成', '长', '重', '城'],
            'x': ['西', '厦', '新', '学'],
            't': ['天', '太', '台'],
            'q': ['青', '泉', '庆'],
            'd': ['大', '东', '都'],
            'z': ['中', '郑', '珠', '镇'],
            'j': ['济', '江', '金', '家'],
            'f': ['福', '佛', '方'],
            'h': ['合', '海', '杭', '华', '河', '湖'],
            's': ['石', '上', '山', '深', '苏', '四', '硕', '生'],
            't': ['太', '天', '台'],
            'h': ['呼', '海', '杭', '华', '河', '湖'],
            's': ['沈', '上', '山', '深', '苏', '四', '硕', '生'],
            'c': ['长', '成', '重', '城'],
            'h': ['哈', '海', '杭', '华', '河', '湖'],
            'n': ['南', '宁', '内'],
            'g': ['贵', '广', '国', '工', '高', '公'],
            'k': ['昆', '开'],
            'l': ['兰', '拉', '连'],
            'x': ['西', '厦', '新', '学'],
            'y': ['银', '乌', '拉'],
            'w': ['乌', '武', '无', '外'],
            'l': ['拉', '兰', '连'],
            'h': ['海', '杭', '华', '河', '湖'],
            'n': ['南', '宁', '内']
        };

        // 这里可以实现更复杂的拼音匹配逻辑
        // 目前先返回false，避免误匹配
        return false;
    }

    showSearchResults(results) {
        const resultsContainer = document.getElementById('searchResults');
        if (!resultsContainer) {
            console.error('未找到搜索结果容器');
            return;
        }

        if (results.length === 0) {
            resultsContainer.innerHTML = `<div class="no-results">${t('未找到匹配的人才','No matching profiles')}</div>`;
            return;
        }

        // 显示搜索结果统计
        const statsEl = document.createElement('div');
        statsEl.className = 'search-stats';
        statsEl.textContent = t(`找到 ${results.length} 位人才`, `${results.length} ${results.length===1?'profile':'profiles'}`);

        // 生成人才卡片
        const cardsHtml = results.map(talent => this.createTalentCard(talent)).join('');

        resultsContainer.innerHTML = '';
        resultsContainer.appendChild(statsEl);
        resultsContainer.insertAdjacentHTML('beforeend', cardsHtml);
    }

    createTalentCard(talent) {
        let photoHtml = '';
        if (talent.photo && talent.photo.trim()) {
            // 检查照片数据格式，如果是base64数据则添加前缀
            let photoSrc = talent.photo;
            if (!photoSrc.startsWith('data:') && !photoSrc.startsWith('http')) {
                photoSrc = `data:image/jpeg;base64,${talent.photo}`;
            }
            photoHtml = `<img src="${photoSrc}" alt="${talent.name}" class="talent-photo">`;
        }

        return `
            <div class="talent-card" onclick="analysisPage.showTalentDetail('${talent.id}')">
                ${photoHtml}
                <div class="talent-name">${talent.name || '未知'}</div>
                <div class="talent-info">
                    ${talent.workplace ? `<div>${t('单位：','Organization · ')}${talent.workplace}</div>` : ''}
                    ${talent.city ? `<div>${t('城市：','City · ')}${talent.city}</div>` : ''}
                    ${talent.school ? `<div>${t('学校：','School · ')}${talent.school}</div>` : ''}
                    ${talent.field ? `<div>${t('领域：','Field · ')}${talent.field}</div>` : ''}
                </div>
            </div>
        `;
    }

    showTalentDetail(talentId) {
        const talent = this.dataManager.getTalentById(talentId);
        if (!talent) {
            this.showMessage('未找到人才信息', 'error');
            return;
        }

        // 使用现有的弹窗显示人才详情
        this.showTalentModal(talent);
    }

    showTalentModal(talent) {
        // 创建模态框
        const modal = document.createElement('div');
        modal.className = 'talent-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.8);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        `;

        const modalContent = document.createElement('div');
        modalContent.style.cssText = `
            background: #1a2332;
            border-radius: 12px;
            padding: 30px;
            max-width: 600px;
            width: 100%;
            max-height: 80vh;
            overflow-y: auto;
            border: 1px solid #23304a;
            position: relative;
        `;

        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '×';
        closeBtn.style.cssText = `
            position: absolute;
            top: 15px;
            right: 15px;
            background: none;
            border: none;
            color: #9fb2d9;
            font-size: 24px;
            cursor: pointer;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: all 0.3s;
        `;

        closeBtn.addEventListener('click', () => {
            this.closeTalentModal(modal);
        });

        const talentInfo = this.formatTalentInfo(talent);
        modalContent.innerHTML = talentInfo;
        modalContent.appendChild(closeBtn);
        modal.appendChild(modalContent);

        // 点击背景关闭
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeTalentModal(modal);
            }
        });

        // 设置全局标志，表示弹窗已打开
        window.talentModalOpen = true;

        // 保存当前历史记录状态，用于返回键处理（使用 pushState 构建一层虚拟历史）
        const currentState = history.state;
        history.pushState({ modal: 'talent-detail', previousState: currentState }, '', '');

        // 保存模态框引用，用于返回键关闭
        this.currentTalentModal = modal;

        document.body.appendChild(modal);
    }

    closeTalentModal(modal) {
        if (modal && modal.parentNode) {
            document.body.removeChild(modal);
        }

        // 清除模态框引用和全局标志
        this.currentTalentModal = null;
        window.talentModalOpen = false;

        // 恢复历史记录状态
        if (history.state && history.state.modal === 'talent-detail') {
            // 如果有 previousState，恢复它；否则恢复到 null
            const previousState = history.state.previousState;
            history.replaceState(previousState !== undefined ? previousState : null, '', '');
        }
    }

    formatTalentInfo(talent) {
        const fields = [
            { key:'name', label:t('姓名','Name') },
            { key:'gender', label:t('性别','Gender') },
            { key:'birthDate', label:t('出生年份','Birth year') },
            { key:'education', label:t('学历学位','Education') },
            { key:'school', label:t('毕业院校','School') },
            { key:'city', label:t('所在城市','City') },
            { key:'field', label:t('所属领域','Field') },
            { key:'category', label:t('人才类别','Category') }
        ];
        let html = '';

        // 添加照片（放在最上面）
        if (talent.photo && talent.photo.trim()) {
            // 检查照片数据格式，如果是base64数据则添加前缀
            let photoSrc = talent.photo;
            if (!photoSrc.startsWith('data:') && !photoSrc.startsWith('http')) {
                photoSrc = `data:image/jpeg;base64,${talent.photo}`;
            }

            html += `
                <div style="text-align: center; margin-bottom: 20px;">
                    <img src="${photoSrc}" alt="${talent.name}" style="max-width: 200px; max-height: 280px; border-radius: 8px; border: 1px solid #23304a;">
                </div>
            `;
        }
        html += '<h2 style="color: #e7eefc; margin-bottom: 20px; text-align: center;">' + t('人才详细信息','Profile details') + '</h2>';

        html += '<div style="display: grid; gap: 12px;">';

        fields.forEach(field => {
            const value = talent[field.key];
            if (value && value.trim()) {
                html += `
                    <div style="display: flex; border-bottom: 1px solid #23304a; padding-bottom: 8px;">
                        <div style="min-width: 120px; color: #9fb2d9; font-weight: bold;">${field.label}</div>
                        <div style="color: #e7eefc; flex: 1;">${value}</div>
                    </div>
                `;
            }
        });

        html += '</div>';

        return html;
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    try {
        window.analysisPage = new AnalysisPage();
    } catch (error) {
        console.error('分析页初始化失败:', error);

        // 显示错误信息
        const loadingEl = document.getElementById('loadingStats');
        if (loadingEl) {
            loadingEl.innerHTML = '<div style="color: #dc3545;">页面加载失败，请刷新重试</div>';
        }
    }
});
