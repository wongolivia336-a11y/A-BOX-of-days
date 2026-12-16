// Build a self-contained local preview from the actual PWA UI.
// No service worker, credentials, network calls, or shared storage keys.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const widget=process.argv.includes('--widget');
const file=path=>new URL('./public/'+path,import.meta.url);
const read=path=>readFileSync(file(path),'utf8');
const dataURL=path=>{
  const mime=path.endsWith('.svg')?'image/svg+xml':'image/webp';
  return 'data:'+mime+';base64,'+readFileSync(file(path)).toString('base64');
};
const inline=source=>source.replace(/\.\/(assets\/[\w-]+\.(?:webp|svg))/g,(_,path)=>dataURL(path));

function previewData(){
  const demo=!!document.documentElement.dataset.widgetDemo;
  const key=demo?'box-widget-preview-v1':'box-letters-preview-v1';
  const blank=()=>({records:{},goals:{},opened:{}});
  class DataStore{
    constructor(){
      const today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
      this.cache={current:blank()};
      // Only the downloadable demo contains a ready-to-open sample.
      this.cache.current.goals.kittenWelcome={active:true,title:'小猫的见面礼',paper:'rose',date,
        revealed:false,reward:'今天，去买一枝你喜欢的花吧。\n回来的路上，记得抬头看看月亮。',createdAt:today.toISOString()};
      if(demo){
        const date=new Date(today.getFullYear(),today.getMonth(),today.getDate()+7);
        this.cache.current.goals.sevenDays={active:true,title:'去听一场演出',paper:'rose',
          date:[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'),
          revealed:false,reward:'今晚，尽情唱出最喜欢的那一句吧。',createdAt:today.toISOString()};
        this.fresh=true;
      }
      try{
        const stored=JSON.parse(localStorage.getItem(key));
        if(stored?.records && stored.goals && stored.opened){this.cache.current=stored;this.fresh=false}
      }catch{}
    }
    save(state){
      try{
        localStorage.setItem(key,JSON.stringify(state));
        this.cache.current=structuredClone(state);
        return true;
      }catch{return false}
    }
  }
  window.BoxData={blank,DataStore};
}

function previewStart(){
  const accountScreen=$('#accountScreen'),button=$('#accountButton');
  button.textContent='预览';
  button.setAttribute('aria-label','本机预览说明');
  button.addEventListener('click',()=>notify('预览记录只保存在这个浏览器里，与登录版分开。'));
  state=structuredClone(data.cache.current);
  setIsland('idle');
  render();
  if(document.documentElement.dataset.widgetDemo){
    if(data.fresh){home.pin('sevenDays');data.save(state)}
    selectPage('anticipation');
    showWidget();
  }
}

const app=read('app.js').split('  // Account and network entry point');
if(app.length!==2)throw new Error('Check the application entry point before building the preview.');
const js=['('+previewData+')();',read('paper.js'),read('ritual.js'),read('mood.js'),read('assets/widget.js'),read('assets/island.js'),app[0],
  previewStart.toString().slice(previewStart.toString().indexOf('{')+1,-1),'})();'].join('\n');
const css=read('styles.css')+'\n.account-entry{font:12px sans-serif}.account-entry:after{display:none}';
const html=read('index.html')
  .replace(/<link [^>]+>\s*/g,'')
  .replace(/<script defer[^>]+><\/script>\s*/g,'')
  .replace('<html ',widget?'<html data-widget-demo="true" ':'<html ')
  .replace('<title>',widget?'<title>主屏幕小组件 · ':'<title>给未来的巧克力 · ')
  .replace('</head>',()=>'<style>'+inline(css)+'</style>\n</head>')
  .replace('</body>',()=>'<script>'+inline(js)+'</script>\n</body>');
if(/\.\/assets\/|<script[^>]+src=|\/api\/|serviceWorker\.register/.test(html))
  throw new Error('Unexpected external resource in preview.');
const target=new URL(widget?'A_Box_of_Days_Widget_Preview.html':'A_Box_of_Days_Letters_Preview.html',import.meta.url);
writeFileSync(target,html);
console.log(fileURLToPath(target), Buffer.byteLength(html)+' bytes');
