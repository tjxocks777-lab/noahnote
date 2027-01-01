/* 숫자 뒤의 '개'를 시안에서 숨길 수 있게 감싼다 */
document.querySelectorAll('#cs-preview .np-num').forEach(n=>{const t=n.lastChild;if(t?.nodeType===3){const s=document.createElement('span');s.className='u';s.textContent=t.data;t.replaceWith(s)}});
