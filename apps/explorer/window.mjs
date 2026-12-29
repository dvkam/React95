import { format } from 'oxfmt';

// This form runs inside each preview. Its submit handler reads native form
// data, so it works with the keyboard and never contacts a real printer.
export async function windowDemo(app) {
  const framework = app === 'html' ? 'dom' : app;
  const react = app === 'react';
  const angular = app === 'angular';
  const svelte = app === 'svelte';
  const label = react ? "'aria-label'" : 'ariaLabel';
  const file = 'Print.' + (svelte ? 'svelte' : angular ? 'ts' : 'js');
  const prefix =
    { html: 'mount', solid: 'create', svelte: 'attach', angular: 'connect' }[
      app
    ] ?? '';
  const imports = [
    ['window', react ? 'Window, WindowHeader, WindowContent' : 'Window'],
    ['button', 'Button'],
    ['select', 'SelectNative'],
    ['number-input', app === 'solid' ? 'NumberInputRef' : 'NumberInput']
  ]
    .map(
      ([slug, component]) =>
        `import {${prefix}${component}} from 'kit95/${slug}/${framework}${svelte && slug === 'number-input' ? '/attachment' : ''}';`
    )
    .join('\n');

  const settings = `
  const paper={${label}:'Paper size', name:'paper', defaultValue:'A4', width:'100%',
    options:[{label:'ISO', options:[{value:'A4'},{value:'A5'}]},
    {label:'US',options:[{value:'Letter'},{value:'Legal'}]}]};
  const copies={${label}:'Copies', name:'copies', defaultValue:2,min:1,max:10,width:'100%'};
  const print={type:'submit'${angular ? ' as const' : ''},primary:true,children:'Print'};
  const reset={type:'reset'${angular ? ' as const' : ''},children:'Reset'};
  const root=document.querySelector${angular ? '<HTMLElement>' : ''}('app-root')${angular ? '!' : ''};
  const reopen=document.createElement('button');
  reopen.className='kit95-button';
  reopen.hidden=true;
  reopen.textContent='Open print settings';
  root.after(reopen);
  function closeWindow(){
    root.hidden=true;
    reopen.hidden=false;
    reopen.focus();
  }
  reopen.onclick=()=>{
    reopen.hidden=true;
    root.hidden=false;
    root.querySelector${angular ? '<HTMLButtonElement>' : ''}('.kit95-window-close')${angular ? '!' : ''}.focus();
  };
  function preview(event${angular ? ':SubmitEvent' : ''}){
    event.preventDefault();
    const form=event.currentTarget${angular ? ' as HTMLFormElement' : ''};
    const data=new FormData(form);
    form.querySelector('output')${angular ? '!' : ''}.textContent='Preview: '+data.get('copies')+' × '+data.get('paper');
  }`;

  const layout = `
  const form=document.createElement('form');
  form.innerHTML='<header><strong>Office printer</strong><small>Monthly report.pdf</small></header>'+
    '<label>Paper size<span></span></label><label>Copies<span></span></label>'+
    '<footer><output></output><span></span><span></span></footer>';
  form.onsubmit=preview;
  const [size,number,send,clear]=form.querySelectorAll('span');
  const title=document.createElement('span');
  title.textContent='Print';
  const close=document.createElement('button');
  close.type='button';
  close.textContent='×';
  close.className='kit95-button kit95-window-close';
  close.setAttribute('aria-label','Close print window');
  close.onclick=closeWindow;
  const frame={header:[title,close],children:form};
  `;

  const code = {
    html: `${layout}
      mountSelectNative(size,paper);
      mountNumberInput(number,copies);
      mountButton(send,print);
      mountButton(clear,reset);
      mountWindow(root,frame);`,
    solid: `import {createRoot} from 'solid-js';
      ${layout}
      createRoot(()=>{
        createSelectNative(()=>paper)(size);
        createNumberInputRef(()=>copies)(number);
        createButton(()=>print)(send);
        createButton(()=>reset)(clear);
        createWindow(()=>frame)(root);
      });`,
    svelte: `${layout}
      $effect(()=>{
        const cleanup=[
          attachSelectNative(()=>paper)(size),
          attachNumberInput(()=>copies)(number),
          attachButton(()=>print)(send),
          attachButton(()=>reset)(clear)
        ];
        return ()=>cleanup.forEach(dispose=>dispose?.());
      });
      const show=attachWindow(()=>frame);
      </script>
      <div {@attach show}></div>`,
    angular: `import {ElementRef,signal,provideAppInitializer} from '@angular/core';
      import {createApplication} from '@angular/platform-browser';
      ${layout}
      const host=(node:HTMLElement)=>signal(new ElementRef(node));
      function setup(){
        connectSelectNative(host(size!),()=>paper);
        connectNumberInput(host(number!),()=>copies);
        connectButton(host(send!),()=>print);
        connectButton(host(clear!),()=>reset);
        connectWindow(host(root),()=>frame);
      }
      void createApplication({providers:[provideAppInitializer(setup)]});`,
    vue: `import {createApp,h,Teleport} from 'vue';
      ${layout}
      createApp(()=>[
        h(Window,{options:frame}),
        h(Teleport,{to:size},[h(SelectNative,{options:paper})]),
        h(Teleport,{to:number},[h(NumberInput,copies)]),
        h(Teleport,{to:send},[h(Button,{options:print})]),
        h(Teleport,{to:clear},[h(Button,{options:reset})])
      ]).mount(root);`,
    react: `import {createElement as h} from 'react';
      import {createRoot} from 'react-dom/client';
      const form=h('form',{onSubmit:preview},
        h('header',null,h('strong',null,'Office printer'),h('small',null,'Monthly report.pdf')),
        h('label',null,'Paper size',h(SelectNative,paper)),
        h('label',null,'Copies',h(NumberInput,copies)),
        h('footer',null,h('output'),h(Button,print),h(Button,reset)));
      createRoot(root).render(h(Window,null,h(WindowHeader,null,h('span',null,'Print'),h(Button,{className:'kit95-window-close',onClick:closeWindow,'aria-label':'Close print window'},'×')),h(WindowContent,null,form)));`
  }[app];
  const result = await format(
    file,
    (svelte ? '<script>' : '') + imports + settings + code,
    { singleQuote: true, semi: true, trailingComma: 'none', printWidth: 64 }
  );
  if (result.errors.length) throw new Error(JSON.stringify(result.errors));
  return { file, code: result.code, reports: false };
}
