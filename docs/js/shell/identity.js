/* Optional identity for the combined shell card.
   The value is deliberately kept in settings.identity so JSON backup/restore
   and the existing storage quota reporting continue to work unchanged. */
let identityImageRequest=0;
function getIdentityPreferences(){
  const value=typeof S!=='undefined'&&S&&S.settings?S.settings.identity:null;
  return normalizeIdentitySettings(value);
}
function applyIdentityPreferences(){
  if(typeof S==='undefined'||!S||!document.body)return;
  const p=getIdentityPreferences();
  const title=document.getElementById('headerBrandText');
  const sidebarTitle=document.getElementById('sidebarBrandText');
  if(title&&title.textContent!==p.title)title.textContent=p.title;
  if(sidebarTitle&&sidebarTitle.textContent!==p.title)sidebarTitle.textContent=p.title;
  const text=document.getElementById('identityCustomText');
  if(text){
    if(text.textContent!==p.text)text.textContent=p.text;
    const hidden=!p.text;
    if(text.hidden!==hidden)text.hidden=hidden;
  }
  const masthead=document.getElementById('shellMasthead');
  if(masthead){
    const hasImage=!!p.image,imageValue=hasImage?'url("'+p.image+'")':'none';
    if(masthead.classList.contains('has-identity-image')!==hasImage)masthead.classList.toggle('has-identity-image',hasImage);
    if(masthead.style.getPropertyValue('--identity-image')!==imageValue)masthead.style.setProperty('--identity-image',imageValue);
    const imageState=hasImage?'custom':'none';
    if(masthead.dataset.identityImage!==imageState)masthead.dataset.identityImage=imageState;
  }
}
function identityImagePreviewMarkup(image){
  return image?'<img src="'+esc(image)+'" alt="پیش‌نمایش تصویر پس‌زمینه هدر">':'';
}
function identitySettingsMarkup(p){
  return `<div class="layout-settings-head"><span class="hint">هدر و کارت بالایی</span><button class="btn ghost sm" type="button" data-act="resetIdentityPreferences">بازنشانی هدر</button></div>
  <div class="identity-settings-grid">
    <label class="layout-field" for="identityTitle"><span>نام پلنر</span><input id="identityTitle" data-identity-setting="title" maxlength="60" value="${esc(p.title)}" autocomplete="off"></label>
    <label class="layout-field" for="identityText"><span>متن زیر نام پلنر</span><textarea id="identityText" data-identity-setting="text" maxlength="180" rows="2" placeholder="مثلاً برنامه‌ی آرام من">${esc(p.text)}</textarea></label>
    <label class="layout-field identity-image-field" for="identityImage"><span>تصویر پس‌زمینه هدر (اختیاری)</span><input id="identityImage" type="file" accept="image/png,image/jpeg,image/webp" data-identity-image-input></label>
    <div class="identity-image-preview" data-identity-preview ${p.image?'':'hidden'}>${identityImagePreviewMarkup(p.image)}<button class="btn ghost sm" type="button" data-act="removeIdentityImage">حذف تصویر</button></div>
  </div>
  <div class="hint layout-settings-note">PNG، JPEG یا WebP انتخاب کن. تصویر قبل از ذخیره کوچک می‌شود و همراه بکاپ JSON منتقل می‌شود. برای خوانایی بهتر، یک روکش روی تصویر قرار می‌گیرد.</div>`;
}
function renderIdentitySettings(force){
  const root=document.getElementById('identitySettings');
  if(!root)return;
  const p=getIdentityPreferences();
  const title=root.querySelector('[data-identity-setting="title"]');
  if(force||!title){
    root.innerHTML=identitySettingsMarkup(p);
    return;
  }
  const text=root.querySelector('[data-identity-setting="text"]');
  if(title&&document.activeElement!==title)title.value=p.title;
  if(text&&document.activeElement!==text)text.value=p.text;
  const preview=root.querySelector('[data-identity-preview]');
  if(preview){
    preview.hidden=!p.image;
    const current=preview.querySelector('img');
    if(p.image&&(!current||current.getAttribute('src')!==p.image)){
      preview.innerHTML=identityImagePreviewMarkup(p.image)+'<button class="btn ghost sm" type="button" data-act="removeIdentityImage">حذف تصویر</button>';
    }else if(!p.image&&current){
      preview.innerHTML='<button class="btn ghost sm" type="button" data-act="removeIdentityImage">حذف تصویر</button>';
    }
  }
}
function writeIdentityPreferences(immediate){
  if(typeof PlannerStore!=='undefined'&&PlannerStore){
    if(immediate&&typeof PlannerStore.writeNow==='function')PlannerStore.writeNow();
    else if(typeof PlannerStore.writeSoon==='function')PlannerStore.writeSoon();
    return;
  }
  try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
}
function updateIdentityPreference(key,value,immediate){
  if(typeof S==='undefined'||!S)return;
  if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={};
  const next=Object.assign({},getIdentityPreferences(),{[key]:value});
  S.settings.identity=normalizeIdentitySettings(next);
  applyIdentityPreferences();
  /* Keep the controls mounted while the user moves between fields. Rebuilding
     on `change` detaches the next field before its input event can arrive. */
  renderIdentitySettings();
  writeIdentityPreferences(!!immediate);
}
function resetIdentityPreferences(){
  if(typeof S==='undefined'||!S)return;
  identityImageRequest+=1;
  if(S.settings)delete S.settings.identity;
  applyIdentityPreferences();
  renderIdentitySettings(true);
  writeIdentityPreferences(true);
  if(typeof toast==='function')toast('هدر به حالت پیش‌فرض برگشت');
}
function removeIdentityImage(){
  if(typeof S==='undefined'||!S)return;
  identityImageRequest+=1;
  const next=Object.assign({},getIdentityPreferences(),{image:''});
  if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={};
  S.settings.identity=normalizeIdentitySettings(next);
  applyIdentityPreferences();
  renderIdentitySettings(true);
  writeIdentityPreferences(true);
  if(typeof toast==='function')toast('تصویر پس‌زمینه حذف شد');
}

/* Resize before writing to localStorage. A large camera photo should not fill
   the planner's backup quota; the canvas is local and never uploads anywhere. */
function identityCanvasDataURL(image,maxDimension,quality){
  const width=image.naturalWidth||image.width;
  const height=image.naturalHeight||image.height;
  if(!width||!height)throw new Error('invalid image dimensions');
  const scale=Math.min(1,maxDimension/Math.max(width,height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
  const context=canvas.getContext&&canvas.getContext('2d');
  if(!context)throw new Error('canvas unavailable');
  context.drawImage(image,0,0,canvas.width,canvas.height);
  let output=canvas.toDataURL('image/webp',quality);
  if(!/^data:image\/webp;base64,/.test(output))output=canvas.toDataURL('image/jpeg',quality);
  return output;
}
function readIdentityImageFile(file){
  return new Promise((resolve,reject)=>{
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)){
      reject(new Error('unsupported image type'));return;
    }
    if(file.size>8*1024*1024){reject(new Error('image too large'));return;}
    if(typeof FileReader==='undefined'||typeof Image==='undefined'){
      reject(new Error('image reader unavailable'));return;
    }
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('image read failed'));
    reader.onload=()=>{
      const source=String(reader.result||'');
      if(!/^data:image\/(?:png|jpeg|webp);base64,/.test(source)){
        reject(new Error('invalid image data'));return;
      }
      let image;
      try{image=new Image();}catch(e){reject(e);return;}
      image.onerror=()=>reject(new Error('image decode failed'));
      image.onload=()=>{
        try{
          let output=identityCanvasDataURL(image,1280,.8);
          if(output.length>1400000)output=identityCanvasDataURL(image,960,.7);
          if(output.length>1500000)throw new Error('compressed image too large');
          const normalized=normalizeIdentitySettings({image:output}).image;
          if(!normalized)throw new Error('invalid compressed image');
          resolve(normalized);
        }catch(e){reject(e);}
      };
      image.src=source;
    };
    reader.readAsDataURL(file);
  });
}
function handleIdentityImage(file){
  const request=++identityImageRequest;
  const input=document.querySelector('[data-identity-image-input]');
  if(input)input.value='';
  if(!file)return;
  if(typeof toast==='function')toast('در حال آماده‌سازی تصویر…');
  readIdentityImageFile(file).then(image=>{
    if(request!==identityImageRequest)return;
    const next=Object.assign({},getIdentityPreferences(),{image});
    if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={};
    S.settings.identity=normalizeIdentitySettings(next);
    applyIdentityPreferences();
    renderIdentitySettings(true);
    writeIdentityPreferences(true);
    if(typeof toast==='function')toast('تصویر هدر ذخیره شد');
  }).catch(()=>{
    if(request!==identityImageRequest)return;
    if(typeof toast==='function')toast('تصویر انتخاب نشد؛ PNG، JPEG یا WebP تا ۸ مگابایت انتخاب کن');
  });
}

document.addEventListener('input',event=>{
  const el=event.target&&event.target.closest?event.target.closest('[data-identity-setting]'):null;
  if(el)updateIdentityPreference(el.dataset.identitySetting,el.value,false);
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(!el)return;
  if(el.matches&&el.matches('[data-identity-image-input]')){
    handleIdentityImage(el.files&&el.files[0]);return;
  }
  const field=el.closest?el.closest('[data-identity-setting]'):null;
  if(field)updateIdentityPreference(field.dataset.identitySetting,field.value,true);
});
document.addEventListener('click',event=>{
  const el=event.target&&event.target.closest?event.target.closest('[data-act]'):null;
  if(!el)return;
  if(el.dataset.act==='resetIdentityPreferences')resetIdentityPreferences();
  if(el.dataset.act==='removeIdentityImage')removeIdentityImage();
});
