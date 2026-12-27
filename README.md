# 人才图谱 · Talent Atlas

[中文演示](https://hyx21539.github.io/talent-atlas/zh.html) · [English demo](https://hyx21539.github.io/talent-atlas/)

我为一家小型单位做了这张地图，用来介绍本地人才。地图按毕业院校所在地统计人数，无法确定时使用所在城市。点击浙江省可以看到 4 份示例资料，也可以按学校、城市或专业领域搜索。

I built this map for a small organization to introduce local talent. It groups people by university location, using their city when the school location is unknown. Select Zhejiang to see four example profiles, or search by school, city or field.

![人才分布地图 · Talent distribution by province](docs/preview.png)

这里展示的是 Web 和 Android 项目中的地图页。演示使用 18 份虚构资料，未包含真实名单、登录和文件导入功能。

This demo shows the map page from the web and Android app. It uses 18 fictional profiles and excludes private records, sign-in and file imports.

## 本地运行 · Run locally

用浏览器打开 [zh.html](zh.html)（中文）或 [index.html](index.html)（英文），离线也能用。使用 Node.js 22 或更高版本运行 `node --test`，可检查两种语言下的地图人数和检索结果。

Open [zh.html](zh.html) for Chinese or [index.html](index.html) for English. Both pages work offline. Run `node --test` with Node.js 22 or later to check map counts and searches in both languages.

底图沿用原项目的省级边界数据。The map uses the original project's province boundaries.

[Apache ECharts 6.0.0](https://echarts.apache.org/) · [许可证 / License](libs/echarts/LICENSE) · [声明 / Notice](libs/echarts/NOTICE)
