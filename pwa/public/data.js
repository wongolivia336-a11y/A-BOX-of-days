/* Per-account offline cache and version-aware synchronization. */
(() => {
  'use strict';
  const PREFIX = 'aboxofdays-account-v2:';
  const LAST_USER = 'aboxofdays-last-user-v2';
  const blank = () => ({opened:{},records:{},goals:{}});
  const copy = value => structuredClone(value);
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

  // Independent days and wishes merge automatically; competing edits do not.
  function mergeStates(base, local, remote) {
    const merged = blank(), conflicts = [];
    for (const group of ['opened','records','goals']) {
      const old = base?.[group] || {}, mine = local?.[group] || {}, theirs = remote?.[group] || {};
      for (const key of new Set([...Object.keys(old),...Object.keys(mine),...Object.keys(theirs)])) {
        const before=old[key], a=mine[key], b=theirs[key];
        let value;
        if (same(a,b)) value=a;
        else if (same(a,before)) value=b;
        else if (same(b,before)) value=a;
        else { value=a; conflicts.push({group,key,local:a,remote:b}); }
        if (value !== undefined) merged[group][key]=copy(value);
      }
    }
    return {merged,conflicts};
  }
  class DataStore extends EventTarget {
    constructor() {
      super(); this.user=null; this.cache=null; this.status='starting'; this.syncing=false;
      this.timer=0; this.needsSync=false; this.conflict=null; this.generation=0;
      window.addEventListener('online',()=>this.schedule(0));
      document.addEventListener('visibilitychange',()=>{ if (!document.hidden) this.schedule(0); });
    }
    emit(type,detail={}) { this.dispatchEvent(new CustomEvent(type,{detail})); }
    setStatus(status) { this.status=status; this.emit('status',{status}); }
    async request(path, options={}) {
      const res = await fetch(path,{credentials:'same-origin',cache:'no-store',...options,
        headers:{...(options.body ? {'Content-Type':'application/json'} : {}),...(options.headers||{})}});
      const body = await res.json().catch(()=>({}));
      if (!res.ok) { const err=new Error(body.error || '暂时无法连接'); err.status=res.status; err.body=body; throw err; }
      return body;
    }
    cacheKey(user=this.user) { return PREFIX + user.id; }
    readCache(user) {
      try {
        const parsed=JSON.parse(localStorage.getItem(this.cacheKey(user)) || 'null');
        if (parsed && parsed.current && parsed.base && Number.isSafeInteger(parsed.revision)) return parsed;
      } catch {}
      return {revision:0,base:blank(),current:blank(),dirty:false};
    }
    persist() {
      if (!this.user || !this.cache) return false;
      try {
        localStorage.setItem(this.cacheKey(),JSON.stringify(this.cache));
        localStorage.setItem(LAST_USER,JSON.stringify(this.user));
        return true;
      } catch {
        this.emit('warning',{message:'浏览器无法保存本机记录，请检查存储空间或浏览器设置。'});
        return false;
      }
    }
    activate(user) {
      this.generation++; this.user=user; this.cache=this.readCache(user); this.conflict=null;
      this.persist(); this.emit('change',{state:copy(this.cache.current),user});
      this.emit('activated',{user});
    }
    async start() {
      let last=null;
      try { last=JSON.parse(localStorage.getItem(LAST_USER) || 'null'); } catch {}
      try {
        const {user}=await this.request('./api/auth/me');
        if (!user) {
          const unsynced=last?.id ? this.readCache(last).dirty : false;
          this.setStatus('signed-out'); this.emit('auth-required',{expired:unsynced}); return;
        }
        this.activate(user); this.schedule(0);
      } catch {
        if (last?.id && last?.email) {
          this.activate(last); this.setStatus('offline');
        } else { this.setStatus('offline-signed-out'); this.emit('auth-required',{offline:true}); }
      }
    }
    async authenticate(mode,email,password) {
      const response=await this.request('./api/auth/'+mode,{method:'POST',body:JSON.stringify({email,password})});
      if (response.verificationRequired) return response;
      this.activate(response.user); this.schedule(0); return response;
    }
    async action(path, body) { return this.request('./api/auth/'+path,{method:'POST',body:JSON.stringify(body)}); }
    save(state) {
      if (!this.cache) return false;
      const previous=this.cache.current,wasDirty=this.cache.dirty;
      this.cache.current=copy(state); this.cache.dirty=!same(this.cache.current,this.cache.base);
      if(!this.persist()){
        this.cache.current=previous;this.cache.dirty=wasDirty;
        return false;
      }
      this.emit('change',{state:copy(this.cache.current),user:this.user});
      this.setStatus(this.cache.dirty ? 'pending' : 'synced'); this.schedule(450);
      return true;
    }
    schedule(delay=800) {
      if (!this.user || !this.cache || this.conflict) return;
      this.needsSync=true; clearTimeout(this.timer);
      this.timer=setTimeout(()=>this.sync(),delay);
    }
    async sync() {
      if (!this.user || !this.cache || this.conflict || this.syncing) return;
      this.syncing=true; this.needsSync=false; const generation=this.generation;
      this.setStatus('syncing');
      try {
        for (let n=0;n<5;n++) {
          const remote=await this.request('./api/state');
          if (generation !== this.generation) return;
          const result=mergeStates(this.cache.base,this.cache.current,remote.state);
          if (result.conflicts.length) {
            this.conflict={...result,remote};
            this.setStatus('conflict'); this.emit('conflict',{items:result.conflicts}); return;
          }
          this.cache.base=copy(remote.state); this.cache.revision=remote.revision; this.cache.current=result.merged;
          this.cache.dirty=!same(this.cache.current,this.cache.base);
          this.persist(); this.emit('change',{state:copy(this.cache.current),user:this.user});
          if (!this.cache.dirty) { this.setStatus('synced'); return; }
          const sent=copy(this.cache.current);
          let saved;
          try {
            saved=await this.request('./api/state',{method:'PUT',body:JSON.stringify({revision:this.cache.revision,state:sent})});
          } catch (error) {
            if (error.status === 409) continue;
            throw error;
          }
          if (generation !== this.generation) return;
          this.cache.base=copy(saved.state); this.cache.revision=saved.revision;
          // current may have been edited while the request was in flight.
          this.cache.dirty=!same(this.cache.current,this.cache.base);
          this.persist();
          if (!this.cache.dirty) { this.setStatus('synced'); return; }
        }
        this.setStatus('pending'); this.needsSync=true;
      } catch (error) {
        if (generation !== this.generation) return;
        if (error.status === 401) { this.setStatus('expired'); this.emit('auth-required',{expired:true}); }
        else if (error.status && error.status < 500) {
          this.setStatus('error'); this.emit('warning',{message:error.message || '这条记录暂时无法同步'});
        } else this.setStatus('offline');
      } finally {
        this.syncing=false;
        if (this.needsSync && !this.conflict && this.user) this.schedule(1200);
      }
    }
    resolveConflict(choice) {
      if (!this.conflict || !this.cache) return;
      const {merged,conflicts,remote}=this.conflict;
      for (const item of conflicts) {
        const value=choice==='cloud' ? item.remote : item.local;
        if (value === undefined) delete merged[item.group][item.key]; else merged[item.group][item.key]=copy(value);
      }
      this.cache.base=copy(remote.state); this.cache.revision=remote.revision;
      this.cache.current=merged; this.cache.dirty=!same(merged,remote.state); this.conflict=null;
      this.persist(); this.emit('change',{state:copy(merged),user:this.user}); this.schedule(0);
    }
    async logout() {
      if (this.cache?.dirty || this.conflict) throw new Error('还有未同步的记录，请先联网同步后再退出。');
      await this.action('logout',{});
      clearTimeout(this.timer); this.generation++; this.user=null; this.cache=null; this.conflict=null;
      try { localStorage.removeItem(LAST_USER); } catch {}
      this.setStatus('signed-out'); this.emit('auth-required',{});
    }
  }
  window.BoxData = { DataStore, mergeStates, blank };
})();
