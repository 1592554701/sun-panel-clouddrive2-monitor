export default {
  appJsonVersion:'1.1',author:'nixx',microAppId:'nixx-cd2-monitor',version:'1.0.0',
  entry:'main.js',icon:'icon.png',debug:false,
  appInfo:{appName:'CloudDrive2 Monitor',description:'$t:ABOUT',networkDescription:'$t:NETWORK'},
  locales:{'zh-CN':'zh-CN.json','en-US':'en-US.json'},defaultLocale:'en-US',
  permissions:['network','dataNode'],networkDomains:['localhost'],
  dataNodes:{summary:{scope:'user',isPublic:true},credentials:{scope:'user',isPublic:false}},
};
