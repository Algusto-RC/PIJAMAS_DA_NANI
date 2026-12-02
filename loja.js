"use strict";
const catalog=window.NANI_CATALOG;
const receivedContact=new URLSearchParams(window.location.hash.slice(1)).get("wa")||"";
const contact=/^55[1-9][0-9]{9,10}$/.test(receivedContact)?receivedContact:"";
if(contact)document.querySelectorAll('a[href="#catalogo"],a[href="#como"],a.brand').forEach(a=>a.addEventListener("click",e=>{const target=e.currentTarget.getAttribute("href").slice(1);if(!target&&e.currentTarget.getAttribute("href")!=="#")return;e.preventDefault();(target?document.getElementById(target):document.body)?.scrollIntoView({block:"start"});}));
const validSize=(p,value)=>{const parts=value.split(" / ");return parts.length===p.options.length&&p.options.every((g,i)=>g.sizes.includes(parts[i]));};
const showSize=(p,value)=>p.options.length===1?value:value.split(" / ").map((v,i)=>p.options[i].label+": "+v).join(" · ");
const el=id=>document.getElementById(id);
const money=c=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100);
const normalize=text=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
let category="Todos", basket={};
const productKey=(id,size)=>id+"|"+size;
try{const recovered=JSON.parse(localStorage.getItem("nani-demo-v2")||"{}");for(const [key,qty] of Object.entries(recovered??{})){const [id,size]=key.split("|");if(catalog[+id]&&validSize(catalog[+id],size)&&Number.isInteger(qty)&&qty>0&&qty<=20)basket[key]=qty;}}catch{}
function persist(){try{localStorage.setItem("nani-demo-v2",JSON.stringify(basket));}catch{}}
function render(){
const query=normalize(el("search").value.trim());
const list=catalog.filter(p=>(category==="Todos"||p.category===category)&&normalize([p.name,p.category,p.kind,p.desc].join(" ")).includes(query));
el("results").textContent=list.length+" "+(list.length===1?"peça ilustrativa":"peças ilustrativas");
el("grid").innerHTML=list.length?list.map(p=>'<article class="card"><div class="product-art photo" style="background:'+p.bg+'"><span class="tag">'+p.kind+'</span><img class="art-real" src="'+p.image+'" alt="'+p.name+'" loading="lazy" decoding="async"></div><div class="details"><h3>'+p.name+'</h3><p class="price">'+money(p.price)+'</p><p class="muted">'+p.desc+'</p><div class="product-controls '+(p.options.length>1?"multi":"")+'">'+p.options.map((o,i)=>'<label><span>'+(p.options.length===1?"Tamanho":o.label)+'</span><select aria-label="'+o.label+' para '+p.name+'" id="size-'+p.id+'-'+i+'">'+o.sizes.map(z=>'<option>'+z+'</option>').join("")+'</select></label>').join("")+'<button class="primary" data-add="'+p.id+'">Adicionar</button></div><a class="photo-source" href="'+p.source+'" target="_blank" rel="noopener noreferrer">Foto: '+p.credit+'</a></div></article>').join(""):'<p class="empty">Nenhuma peça encontrada. Tente outro termo ou escolha outra coleção.</p>';
document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===category)));
}
const entries=()=>Object.entries(basket).map(([key,qty])=>{const [id,size]=key.split("|");return {key,qty,size,p:catalog[+id]};});
const subtotal=()=>entries().reduce((a,{qty,p})=>a+qty*p.price,0);
let toastTimer;
function toast(text){el("toast").textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el("toast").textContent="";},2000);}
function renderCart(){
const list=entries(), count=list.reduce((a,b)=>a+b.qty,0);
el("count").textContent=count;
el("bag").setAttribute("aria-label","Abrir sacola, "+count+" peças");
el("lines").innerHTML=list.length?list.map(({key,qty,size,p})=>'<div class="line"><div><h3>'+p.name+'</h3><p class="muted">'+showSize(p,size)+' · '+money(p.price)+'/un.</p></div><div><button class="secondary" data-delta="-1" data-key="'+key+'" aria-label="Diminuir quantidade de '+p.name+'">−</button> <span>'+qty+'</span> <button class="secondary" data-delta="1" data-key="'+key+'" aria-label="Aumentar quantidade de '+p.name+'">+</button></div></div>').join(""):'<p class="empty">Sua sacola está vazia. Escolha uma peça e adicione o tamanho que você quer.</p>';
el("summary").hidden=!list.length;el("total").textContent=money(subtotal());
if(!el("message-box").hidden)updateMessage();
}
function orderMessage(){return ["[TESTE DA VITRINE] Oi! Esta é uma simulação de pedido da Pijamas da Nani.","",...entries().map(({qty,size,p})=>qty+"× "+p.name+" | "+showSize(p,size)+" | "+money(qty*p.price)),"","Subtotal: "+money(subtotal()),"", "Podemos combinar disponibilidade, local de entrega, frete e forma de pagamento?"].join("\n");}
document.querySelectorAll("[data-filter]").forEach(a=>a.addEventListener("click",()=>{category=a.dataset.filter;el("search").value="";render();}));
el("search").addEventListener("input",render);
el("grid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=catalog[+b.dataset.add],size=p.options.map((o,i)=>el("size-"+p.id+"-"+i).value).join(" / "),key=productKey(p.id,size);if((basket[key]||0)>=20){toast("Limite demonstrativo atingido.");return;}basket[key]=(basket[key]||0)+1;persist();renderCart();toast(p.name+" na sacola.");});
el("lines").addEventListener("click",e=>{const b=e.target.closest("[data-delta]");if(!b)return;const {key,delta}=b.dataset;basket[key]=Math.min(20,basket[key]+Number(delta));if(!basket[key])delete basket[key];persist();renderCart();const replacement=[...el("lines").querySelectorAll("button")].find(n=>n.dataset.key===key&&n.dataset.delta===delta);(replacement||el("close-cart")).focus();});
el("bag").addEventListener("click",()=>el("cart").showModal());
el("close-cart").addEventListener("click",()=>el("cart").close());
el("cart").addEventListener("click",e=>{if(e.target===el("cart")&&e.clientX<el("cart").getBoundingClientRect().left)el("cart").close();});
function updateMessage(){const message=orderMessage();el("message").value=message;const url=new URL("https://api.whatsapp.com/send");if(contact)url.searchParams.set("phone",contact);url.searchParams.set("text",message);el("whatsapp").href=url.toString();}
el("preview").addEventListener("click",()=>{el("message-box").hidden=false;updateMessage();el("message").focus();});
el("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(el("message").value);el("copy").textContent="Mensagem copiada";}catch{el("message").select();el("copy").textContent="Texto selecionado para copiar";}});
render();renderCart();

