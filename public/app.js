const input=document.querySelector("#media-url");
const button=document.querySelector("#check-link");
const message=document.querySelector("#form-message");
const tabs=[...document.querySelectorAll(".platform-tab")];
const authorizedTools=document.querySelector("#authorized-tools");
const openOriginal=document.querySelector("#open-original");
const ownedMedia=document.querySelector("#owned-media");
const uploadStatus=document.querySelector("#upload-status");
const saveOwned=document.querySelector("#save-owned");
const directTools=document.querySelector("#direct-tools");
const directDownload=document.querySelector("#direct-download");
const directOpen=document.querySelector("#direct-open");
const directStatus=document.querySelector("#direct-status");
let directMediaUrl="";
const platforms={
 instagram:{label:"Instagram",placeholder:"Paste an Instagram post, Reel or public profile link…",domains:["instagram.com"]},
 facebook:{label:"Facebook",placeholder:"Paste a Facebook video or post link…",domains:["facebook.com","fb.watch"]},
 youtube:{label:"YouTube",placeholder:"Paste a YouTube video or Shorts link…",domains:["youtube.com","youtu.be"]},
 tiktok:{label:"TikTok",placeholder:"Paste a TikTok video link…",domains:["tiktok.com"]},
 pinterest:{label:"Pinterest",placeholder:"Paste a Pinterest pin link…",domains:["pinterest.com","pin.it"]},
 x:{label:"X",placeholder:"Paste a public X post link…",domains:["x.com","twitter.com"]},
 direct:{label:"Direct video URL",placeholder:"Paste a direct .mp4, .webm or .mov video URL…",domains:[]}
};
let selected="instagram",currentObjectUrl=null;
document.querySelector("#year").textContent=new Date().getFullYear();
tabs.forEach(tab=>tab.addEventListener("click",()=>{
 selected=tab.dataset.platform;
 tabs.forEach(item=>{const active=item===tab;item.classList.toggle("active",active);item.setAttribute("aria-selected",String(active));});
 input.value="";input.placeholder=platforms[selected].placeholder;
 message.textContent="Selected "+platforms[selected].label+". Paste a public link to continue.";
 authorizedTools.hidden=true;directTools.hidden=true;input.focus();
}));
button.addEventListener("click",()=>{
 const raw=input.value.trim();authorizedTools.hidden=true;directTools.hidden=true;
 if(!raw){message.textContent="Please paste a "+platforms[selected].label+" link first.";input.focus();return;}
 let url;try{url=new URL(raw);}catch{message.textContent="That doesn't look like a valid web link. Please check it and try again.";return;}
 if(!["http:","https:"].includes(url.protocol)){message.textContent="Please enter a link beginning with https:// or http://.";return;}
 const host=url.hostname.toLowerCase();
 if(selected==="direct"){
   const ext=/\.(mp4|webm|mov|m4v|ogv)(?:$|[?#])/i.test(url.href);
   if(!ext){message.textContent="This doesn't look like a direct video file URL. Use a link ending in .mp4, .webm, .mov, .m4v or .ogv.";return;}
   directMediaUrl=url.href;directOpen.href=url.href;directOpen.hidden=false;directStatus.textContent="Direct video URL recognised. Download will work only if the source allows browser access.";
   directTools.hidden=false;message.textContent="Direct video URL recognised.";return;
 }
 const matches=platforms[selected].domains.some(domain=>host===domain||host.endsWith("."+domain));
 if(!matches){message.textContent="This doesn't look like a "+platforms[selected].label+" link. Choose the matching platform tab and try again.";return;}
 message.textContent=platforms[selected].label+" link recognised.";
 if(selected==="instagram"){openOriginal.href=url.href;authorizedTools.hidden=false;message.textContent="Instagram URL recognised. Automatic fetching of arbitrary public posts isn't available through an authorized public API.";}
 else message.textContent=platforms[selected].label+" link recognised. Direct downloads require an official or otherwise authorized source integration.";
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

directDownload.addEventListener("click",async()=>{
 if(!directMediaUrl)return;
 directDownload.disabled=true;directDownload.textContent="Checking video…";directStatus.textContent="Trying to retrieve the video directly from its source.";
 try{
   const response=await fetch(directMediaUrl,{mode:"cors",credentials:"omit"});
   if(!response.ok)throw new Error("The source did not allow the video request (HTTP "+response.status+").");
   const type=(response.headers.get("content-type")||"").toLowerCase();
   if(!(type.startsWith("video/")||type==="application/octet-stream"))throw new Error("The URL did not return a recognised video file.");
   const length=Number(response.headers.get("content-length")||0);
   if(length>120*1024*1024)throw new Error("This video is larger than the 120 MB browser-download limit.");
   const blob=await response.blob();
   if(blob.size>120*1024*1024)throw new Error("This video is larger than the 120 MB browser-download limit.");
   const blobUrl=URL.createObjectURL(blob);
   const link=document.createElement("a");link.href=blobUrl;
   const pathName=new URL(directMediaUrl).pathname.split("/").pop();
   link.download=pathName||"snapsave-video";
   document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(blobUrl),60000);
   directStatus.textContent="Download started. Please check your browser downloads.";
 }catch(error){
   directStatus.textContent="The source blocks direct browser downloading or does not expose a video file. Use “Open original video” and download only if the source provides an authorized option. "+error.message;
 }finally{directDownload.disabled=false;directDownload.innerHTML="Download video <span>↓</span>";}
});
