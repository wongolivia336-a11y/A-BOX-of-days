// Build a self-contained local preview from the actual PWA UI.
// No service worker, credentials, network calls, or shared storage keys.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const file=path=>new URL('./public/'+path,import.meta.url);
const read=path=>readFileSync(file(path),'utf8');
const dataURL=path=>{
  const mime=path.endsWith('.svg')?'image/svg+xml':'image/webp';
  return 'data:'+mime+';base64,'+readFileSync(file(path)).toString('base64');
};
const inline=source=>source.replace(/\.\/(assets\/[\w-]+\.(?:webp|svg))/g,(_,path)=>dataURL(path));

function previewData(){
  const key='box-garden-preview-v1';
  const blank=()=>({records:{},goals:{},opened:{}});
  class DataStore{
    constructor(){
      this.cache={current:blank()};
      try{
        const stored=JSON.parse(localStorage.getItem(key));
        if(stored?.records && stored.goals && stored.opened)this.cache.current=stored;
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
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && !overlay && TODAY!==localDate())render();
  });
}

const app=read('app.js').split('  // Account and network entry point');
if(app.length!==2)throw new Error('Check the application entry point before building the preview.');
const js=['('+previewData+')();',read('ritual.js'),app[0],
  previewStart.toString().slice(previewStart.toString().indexOf('{')+1,-1),'})();'].join('\n');
const css=read('styles.css')+'\n.account-entry{font:12px sans-serif}.account-entry:after{display:none}';
const html=read('index.html')
  .replace(/<link [^>]+>\s*/g,'')
  .replace(/<script defer[^>]+><\/script>\s*/g,'')
  .replace('<title>','<title>花园预览 · ')
  .replace('</head>',()=>'<style>'+inline(css)+'</style>\n</head>')
  .replace('</body>',()=>'<script>'+inline(js)+'</script>\n</body>');
if(/\.\/assets\/|<script[^>]+src=|\/api\/|serviceWorker\.register/.test(html))
  throw new Error('Unexpected external resource in preview.');
const target=new URL('A_Box_of_Days_Garden_Preview.html',import.meta.url);
writeFileSync(target,html);
console.log(fileURLToPath(target), Buffer.byteLength(html)+' bytes');
