"use strict";
const catalog=window.NANI_CATALOG;
const validSize=(p,value)=>{const parts=value.split(" / ");return parts.length===p.options.length&&p.options.every((g,i)=>g.sizes.includes(parts[i]));};
const showSize=(p,value)=>p.options.length===1?value:value.split(" / ").map((v,i)=>p.options[i].label+": "+v).join(" · ");
const el=id=>document.getElementById(id);
const money=c=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100);
const normalize=text=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
let category="Todos", basket={};
const productKey=(id,size)=>id+"|"+size;
try{const recovered=JSON.parse(localStorage.getItem("nani-demo-pagamento-v1")||"{}");for(const [key,qty] of Object.entries(recovered??{})){const [id,size]=key.split("|");if(catalog[+id]&&validSize(catalog[+id],size)&&Number.isInteger(qty)&&qty>0&&qty<=20)basket[key]=qty;}}catch{}
function persist(){try{localStorage.setItem("nani-demo-pagamento-v1",JSON.stringify(basket));}catch{}}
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
if(checkoutStage==="payment")renderPayment();
}
document.querySelectorAll("[data-filter]").forEach(a=>a.addEventListener("click",()=>{category=a.dataset.filter;el("search").value="";render();}));
el("search").addEventListener("input",render);
el("grid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const p=catalog[+b.dataset.add],size=p.options.map((o,i)=>el("size-"+p.id+"-"+i).value).join(" / "),key=productKey(p.id,size);if((basket[key]||0)>=20){toast("Limite demonstrativo atingido.");return;}basket[key]=(basket[key]||0)+1;persist();renderCart();toast(p.name+" na sacola.");});
el("lines").addEventListener("click",e=>{const b=e.target.closest("[data-delta]");if(!b)return;const {key,delta}=b.dataset;basket[key]=Math.min(20,basket[key]+Number(delta));if(!basket[key])delete basket[key];persist();renderCart();const replacement=[...el("lines").querySelectorAll("button")].find(n=>n.dataset.key===key&&n.dataset.delta===delta);(replacement||el("close-cart")).focus();});
el("bag").addEventListener("click",()=>el("cart").showModal());
el("close-cart").addEventListener("click",()=>el("cart").close());
el("cart").addEventListener("click",e=>{if(e.target===el("cart")&&e.clientX<el("cart").getBoundingClientRect().left)el("cart").close();});
let checkoutStage="basket";
let processing=false;
const shipping=()=>document.querySelector('input[name="delivery"]:checked')?.value==="pickup"?0:1290;
const selectedMethod=()=>document.querySelector('input[name="payment"]:checked')?.value==="card"?"card":"pix";
const grandTotal=()=>subtotal()+shipping();
function setStage(stage){
  checkoutStage=stage;
  el("basket-stage").hidden=stage!=="basket";
  el("payment-stage").hidden=stage!=="payment";
  el("receipt-stage").hidden=stage!=="receipt";
  el("cart-title").textContent={basket:"Sacola",payment:"Pagamento",receipt:"Confirmação"}[stage];
  el("checkout-step").textContent={basket:"ETAPA 1 DE 3 · CONFERÊNCIA",payment:"ETAPA 2 DE 3 · PAGAMENTO",receipt:"ETAPA 3 DE 3 · CONFIRMAÇÃO"}[stage];
}
function renderPayment(){
  const card=selectedMethod()==="card", total=grandTotal(), n=Number(el("installments").value)||1;
  el("checkout-items").textContent=money(subtotal());
  el("checkout-shipping").textContent=shipping()?money(shipping()):"Grátis";
  el("checkout-total").textContent=money(total);
  el("pix-instructions").hidden=card;
  el("card-instructions").hidden=!card;
  el("installments").innerHTML=[1,2,3].map(i=>'<option value="'+i+'">'+(i===1?"1× de "+money(total):i+"× de até "+money(Math.ceil(total/i)))+'</option>').join("");
  el("installments").value=String(n);
  el("payment-run").textContent=card?"Simular pagamento com cartão":"Simular pagamento via Pix";
}
function setProcessing(value){
  processing=value;
  for(const input of document.querySelectorAll("#payment-stage input, #payment-stage select, #payment-stage button"))input.disabled=value;
}
function runPayment(){
  if(processing||checkoutStage!=="payment" || !entries().length)return;
  const method=selectedMethod(), n=Number(el("installments").value)||1;
  const declined=method==="card"&&el("scenario").value==="declined", total=grandTotal();
  const status=el("payment-status");
  status.className="payment-status";
  status.textContent=method==="pix"?"Aguardando confirmação do Pix de teste…":"Processando o cartão de teste…";
  setProcessing(true);
  setTimeout(()=>{
    setProcessing(false);
    if(declined){
      status.className="payment-status error";
      status.textContent="Cartão de teste recusado. Sua sacola continua aqui; tente de novo ou escolha Pix.";
      el("payment-run").focus();
      return;
    }
    el("receipt-id").textContent="Pedido fictício NANI-DEMO-"+Date.now().toString(36).slice(-5).toUpperCase();
    el("receipt-method").textContent=method==="pix"?"Pix de teste · aprovação automática simulada":("Cartão de teste · "+(n===1?"à vista":n+" parcelas sem juros"));
    el("receipt-total").textContent=money(total);
    setStage("receipt");basket={};persist();renderCart();el("checkout-reset").focus();
  },850);
}
el("checkout-start").addEventListener("click",()=>{if(!entries().length)return;setStage("payment");el("payment-status").textContent="";renderPayment();el("payment-run").focus();});
el("checkout-back").addEventListener("click",()=>{if(!processing){setStage("basket");el("checkout-start").focus();}});
el("payment-run").addEventListener("click",runPayment);
el("payment-stage").addEventListener("change",()=>{el("payment-status").textContent="";renderPayment();});
el("checkout-reset").addEventListener("click",()=>{setStage("basket");el("cart").close();});
el("cart").addEventListener("close",()=>{if(checkoutStage==="receipt")setStage("basket");});
render();renderCart();
