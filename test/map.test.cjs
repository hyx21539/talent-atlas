const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function load(pageName) {
    const context = vm.createContext({
        location: {pathname: '/' + pageName},
        window: {},
        document: {addEventListener() {}},
        console, atob, TextDecoder, setTimeout
    });
    for (const file of ['libs/echarts/china.geo.b64.js','assets/js/demo.js','assets/js/analysis.js']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
    }
    return vm.runInContext('({page:Object.create(AnalysisPage.prototype),rows:samples,region})',context);
}

for (const lang of ['index.html','zh.html']) {
    test(lang + ' – each map count matches its sidebar results', async () => {
        const {page,rows,region} = load(lang);
        await page.loadChinaGeoData();
        let options;
        page.updateMapDirectly({setOption(o){options=o}, on(){}, off(){}},rows);
        const data = options.series[0].data.filter(p => p.name);
        assert.equal(data.length,34);
        assert.equal(data.reduce((total,p)=>total+p.value,0),rows.length);
        for (const {name,value} of data) {
            const label = region(name);
            if (lang === 'index.html') assert.match(label,/^[A-Za-z ]+$/);
            assert.equal(page.searchTalents(rows,label).length,value,label);
        }
    });
}
test('province search uses the school when city and school differ', () => {
    const {page,rows} = load('index.html');
    const sample = [{...rows[0],city:'Shanghai'}];
    assert.equal(page.searchTalents(sample,'Zhejiang').length,1);
    assert.equal(page.searchTalents(sample,'Shanghai').length,0);
});
test('search accepts a city, field or school', () => {
    const {page,rows} = load('index.html');
    for (const term of ['Hangzhou','physics','Fudan University']) {
        assert.ok(page.searchTalents(rows,term).length>0);
    }
});
