# Talent Atlas · 人才图谱

[English demo](https://hyx21539.github.io/talent-atlas/) · [中文演示](https://hyx21539.github.io/talent-atlas/zh.html)

I built this map for a small organization to introduce local talent. Select a province to see where people studied, then open a profile or search by school, city or field.

![Talent Atlas province map with fictional sample data](docs/preview.png)

The map groups people by the location of their university, with city as a fallback. For example, selecting Zhejiang opens the four sample profiles counted there. The **View** menu switches to charts by field, education, age group, category or province.

This is the map page from the original web and Android project. The demo uses 18 fictional profiles and leaves out private records, sign-in and file imports.

## Run locally

Open `index.html` or `zh.html` in a browser. Both pages work offline. Run `node --test` with Node.js 22+ to check province counts and searches in both languages.

The map uses the project's bundled province boundaries and [Apache ECharts 6.0.0](https://echarts.apache.org/). See the ECharts [license](libs/echarts/LICENSE) and [notice](libs/echarts/NOTICE).
