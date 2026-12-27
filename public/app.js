const input=document.querySelector("#media-url");
const button=document.querySelector("#check-link");
const message=document.querySelector("#form-message");
const tabs=[...document.querySelectorAll(".platform-tab")];
const authorizedTools=document.querySelector("#authorized-tools");
const openOriginal=document.querySelector("#open-original");
const ownedMedia=document.querySelector("#owned-media");
const uploadStatus=document.querySelector("#upload-status");
const saveOwned=document.querySelector("#save-owned");
const platforms={
 instagram:{label:"Instagram",placeholder:"Paste an Instagram post, Reel or public profile link…",domains:["instagram.com"]},
 facebook:{label:"Facebook",placeholder:"Paste a Facebook video or post link…",domains:["facebook.com","fb.watch"]},
 youtube:{label:"YouTube",placeholder:"Paste a YouTube video or Shorts link…",domains:["youtube.com","youtu.be"]},
 tiktok:{label:"TikTok",placeholder:"Paste a TikTok video link…",domains:["tiktok.com"]},
 pinterest:{label:"Pinterest",placeholder:"Paste a Pinterest pin link…",domains:["pinterest.com","pin.it"]},
 x:{label:"X",placeholder:"Paste a public X post link…",domains:["x.com","twitter.com"]}
};
let selected="instagram",currentObjectUrl=null;
document.querySelector("#year").textContent=new Date().getFullYear();
tabs.forEach(tab=>tab.addEventListener("click",()=>{
 selected=tab.dataset.platform;
 tabs.forEach(item=>{const active=item===tab;item.classList.toggle("active",active);item.setAttribute("aria-selected",String(active));});
 input.value="";input.placeholder=platforms[selected].placeholder;
 message.textContent="Selected "+platforms[selected].label+". Paste a public link to continue.";
 authorizedTools.hidden=true;input.focus();
}));
button.addEventListener("click",()=>{
 const raw=input.value.trim();authorizedTools.hidden=true;
 if(!raw){message.textContent="Please paste a "+platforms[selected].label+" link first.";input.focus();return;}
 let url;try{url=new URL(raw);}catch{message.textContent="That doesn't look like a valid web link. Please check it and try again.";return;}
 if(!["http:","https:"].includes(url.protocol)){message.textContent="Please enter a link beginning with https:// or http://.";return;}
 const host=url.hostname.toLowerCase();
 const matches=platforms[selected].domains.some(domain=>host===domain||host.endsWith("."+domain));
 if(!matches){message.textContent="This doesn't look like a "+platforms[selected].label+" link. Choose the matching platform tab and try again.";return;}
 message.textContent=platforms[selected].label+" link recognised.";
 if(selected==="instagram"){openOriginal.href=url.href;authorizedTools.hidden=false;message.textContent="Instagram URL recognised. Automatic fetching of arbitrary public posts isn't available through an authorized public API.";}
 else message.textContent=platforms[selected].label+" link recognised. This source's permitted integration is not enabled yet.";
});
ownedMedia.addEventListener("change",()=>{
 const file=ownedMedia.files&&ownedMedia.files[0];saveOwned.hidden=true;
 if(currentObjectUrl){URL.revokeObjectURL(currentObjectUrl);currentObjectUrl=null;}
 if(!file){uploadStatus.textContent="No file selected.";return;}
 if(!file.type.startsWith("image/")&&!file.type.startsWith("video/")){uploadStatus.textContent="Please choose an image or video file.";ownedMedia.value="";return;}
 currentObjectUrl=URL.createObjectURL(file);saveOwned.href=currentObjectUrl;saveOwned.download=file.name||"snapsave-media";
 saveOwned.textContent="Save "+(file.name||"selected file");saveOwned.hidden=false;
 uploadStatus.textContent="Ready: "+file.name+" ("+Math.round(file.size/1024)+" KB). This file stays in your browser.";
});
input.addEventListener("keydown",e=>{if(e.key==="Enter")button.click();});
window.addEventListener("beforeunload",()=>{if(currentObjectUrl)URL.revokeObjectURL(currentObjectUrl);});
