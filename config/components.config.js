import {Widget} from '../src/components/widget.js';
import {WidgetConfig} from '../src/components/widgetConfig.js';
import {MainPage} from '../src/components/mainPage.js';
export default {pages:{
  'cd2-settings':{component:WidgetConfig,headerTextColor:'#000000',headerTextColorDark:'#ffffff',background:'#ffffff',backgroundDark:'#112136'},
  'cd2-detail':{component:MainPage,type:'main',headerTextColor:'#000000',headerTextColorDark:'#ffffff',background:'#ffffff',backgroundDark:'#112136'},
},widgets:{'cd2-monitor':{component:Widget,background:'transparent',backgroundDark:'transparent',configComponentName:'cd2-settings',size:['2x2','2x1','1x1','2x4','4x4','1xfull','1x2'],widgetName:'CloudDrive2 Monitor',widgetDescription:'$t:WIDGET'}}};

