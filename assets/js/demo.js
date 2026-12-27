// The demo keeps the source map's region keys for both languages.
const zh = location.pathname.endsWith('/zh.html');
const t = (cn, en) => zh ? cn : en;
const provinces = {
    '北京市':'Beijing', '天津市':'Tianjin', '河北省':'Hebei', '山西省':'Shanxi',
    '内蒙古自治区':'Inner Mongolia', '辽宁省':'Liaoning', '吉林省':'Jilin', '黑龙江省':'Heilongjiang',
    '上海市':'Shanghai', '江苏省':'Jiangsu', '浙江省':'Zhejiang', '安徽省':'Anhui',
    '福建省':'Fujian', '江西省':'Jiangxi', '山东省':'Shandong', '河南省':'Henan',
    '湖北省':'Hubei', '湖南省':'Hunan', '广东省':'Guangdong', '广西壮族自治区':'Guangxi',
    '海南省':'Hainan', '重庆市':'Chongqing', '四川省':'Sichuan', '贵州省':'Guizhou',
    '云南省':'Yunnan', '西藏自治区':'Tibet', '陕西省':'Shaanxi', '甘肃省':'Gansu',
    '青海省':'Qinghai', '宁夏回族自治区':'Ningxia', '新疆维吾尔自治区':'Xinjiang',
    '台湾省':'Taiwan', '香港特别行政区':'Hong Kong', '澳门特别行政区':'Macao',
    '南海诸岛':'South China Sea Islands'
};
function region(name) { return zh ? name : provinces[name] || name; }

const schools = [
    ['浙江大学','Zhejiang University','杭州','Hangzhou'],
    ['复旦大学','Fudan University','上海','Shanghai'],
    ['南京大学','Nanjing University','南京','Nanjing'],
    ['中山大学','Sun Yat-sen University','广州','Guangzhou'],
    ['清华大学','Tsinghua University','北京','Beijing'],
    ['武汉大学','Wuhan University','武汉','Wuhan'],
    ['山东大学','Shandong University','济南','Jinan'],
    ['厦门大学','Xiamen University','厦门','Xiamen'],
    ['东南大学','Southeast University','南京','Nanjing'],
    ['上海交通大学','Shanghai Jiao Tong University','上海','Shanghai']
];
const fields = [
    ['计算机科学','Computer science'], ['医学','Medicine'], ['材料工程','Materials'],
    ['物理学','Physics'], ['数学','Mathematics'], ['建筑学','Architecture']
];
const categories = [['科研人员','Research'],['工程师','Engineering'],['教师','Education']];
const degrees = [['博士','PhD'],['硕士','Master’s'],['本科','Bachelor’s']];
// Wholly fictional records. No storage, file import or remote lookup.
const samples = [0,1,2,3,0,4,5,6,7,8,9,0,3,4,8,0,6,1].map((index,i) => {
    const [schoolCN,schoolEN,cityCN,cityEN] = schools[index];
    const n = String(i+1).padStart(2,'0');
    return {
        id:'demo-'+n, name:t('示例','Profile ')+n,
        schoolCN, school:t(schoolCN,schoolEN), city:t(cityCN,cityEN),
        gender:i%2 ? t('男','Male') : t('女','Female'),
        field:t(...fields[i%fields.length]), category:t(...categories[(index+i)%3]),
        birthDate:String(1971+(i*7)%31), education:t(...degrees[(i+index*2)%3])
    };
});
window.dataManager = {
    getAllTalents: () => samples,
    getTalentById: id => samples.find(p => p.id === id),
    getStatistics(rows) {
        const male = rows.filter(p => p.gender === t('男','Male')).length;
        return {total:rows.length, male, female:rows.length-male};
    }
};
window.dataManagerInitialized = true;
