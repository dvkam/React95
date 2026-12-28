import { format } from 'oxfmt';

import { STANDALONE_CONTROLS } from './standalone-controls.ts';

// The downloadable HTML files and the six live examples use the same data.
export const offlineSamples = {
  Anchor: { href: '#instructions', children: 'Show instructions' },
  AppBar: { position: 'sticky', children: 'Inbox • 3 unread' },
  Avatar: { children: 'MK', size: 48 },
  Checkbox: { label: 'Print in color', defaultChecked: true },
  ColorInput: { ariaLabel: 'Ink color', defaultValue: '#008080', name: 'ink' },
  Counter: { value: 42, size: 'lg' },
  DatePicker: { label: 'Print date', name: 'date', defaultValue: '1995-08-24' },
  Frame: {
    variant: 'field',
    children: 'Ready to print',
    style: { padding: 12 }
  },
  GroupBox: { label: 'Printer', children: 'Office LaserJet' },
  Handle: { size: 36 },
  Hourglass: { size: '3rem' },
  Monitor: { children: 'Online' },
  NumberInput: {
    ariaLabel: 'Copies',
    name: 'copies',
    defaultValue: 2,
    min: 1,
    max: 10,
    width: 132
  },
  Select: {
    ariaLabel: 'Paper',
    name: 'paper',
    defaultValue: 'a4',
    options: [
      { label: 'A4', value: 'a4' },
      { label: 'Letter', value: 'letter' }
    ]
  },
  Tabs: {
    ariaLabel: 'Printer',
    items: [
      {
        id: 'general',
        panelId: 'general-panel',
        label: 'General',
        panel: 'Print in color.'
      },
      {
        id: 'paper',
        panelId: 'paper-panel',
        label: 'Paper',
        panel: 'A4, portrait.'
      }
    ]
  },
  TreeView: {
    ariaLabel: 'Project',
    tree: [
      {
        id: 1,
        label: 'Files',
        items: [
          { id: 2, label: 'Letter.txt' },
          { id: 3, label: 'Ticket.pdf' }
        ]
      }
    ],
    defaultExpanded: [1]
  },
  ProgressBar: { ariaLabel: 'Copying files', value: 64, variant: 'tile' },
  Radio: { label: 'Portrait', name: 'orientation', value: 'portrait' },
  ScrollView: {
    scrollLabel: 'Project notes',
    style: { height: 100, padding: 8 },
    children: 'Project notes. '.repeat(60)
  },
  Separator: { orientation: 'horizontal', size: '100%' },
  Slider: {
    ariaLabel: 'Volume',
    name: 'volume',
    defaultValue: 40,
    step: 5,
    size: 180
  },
  TextInput: {
    ariaLabel: 'Document name',
    name: 'title',
    defaultValue: 'Letter.txt'
  },
  Toolbar: { children: 'Ready • Page 1 of 3' },
  Window: { children: 'Print preview', style: { padding: 12 } },
  Table: {
    ariaLabel: 'Files',
    columns: [{ key: 'name', label: 'Name' }],
    rows: [{ name: 'Letter.txt' }]
  }
};

// Each snippet is the actual source for one lazy preview. Stateful examples
// use the host's reactive state and the public options for that integration.
export const catalog = STANDALONE_CONTROLS.map(({ slug, smokeCheck }) => {
  const name = slug === 'tabs' ? 'Tabs' : smokeCheck.component;
  return {
    slug,
    name,
    offline: Object.hasOwn(offlineSamples, name) || undefined
  };
});

const ticket = color =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="${color}"/><path d="M12 12H228V108H12Z" stroke="white" fill="none" stroke-dasharray="4"/><text x="35" y="71" font-size="32" fill="white">ADMIT ONE</text></svg>`
  );

function sample(name, app) {
  const react = app === 'react';
  const label =
    react || (app === 'vue' && name === 'NumberInput')
      ? "'aria-label'"
      : 'ariaLabel';
  if (name === 'ScrollView')
    return {
      props:
        "scrollLabel:'Project notes',style:{height:100,padding:8},children:'Project notes. '.repeat(60)"
    };
  if (
    Object.hasOwn(offlineSamples, name) &&
    name !== 'Anchor' &&
    name !== 'DatePicker' &&
    name !== 'Tabs' &&
    !(react && name === 'Table')
  ) {
    const { ariaLabel, ...options } = offlineSamples[name];
    if (name === 'Select') options.role = 'combobox';
    const fields = JSON.stringify(options).slice(1, -1);
    return {
      props: ariaLabel
        ? label + ':' + JSON.stringify(ariaLabel) + ',' + fields
        : fields
    };
  }
  const entries = {
    Anchor: {
      props:
        "href:'#instructions',children:'Show instructions',onClick:event=>{event.preventDefault();report('Choose a folder, then press Save.')}"
    },
    Button: {
      props:
        "children:'Save draft',primary:true,onClick:()=>report('Draft saved locally.')"
    },
    DatePicker: {
      props:
        "date:'1995-08-24',onAccept:date=>report('Selected '+date),onCancel:()=>report('Canceled.')"
    },
    FileDropField: {
      props:
        "accept:['.pdf'],multiple:true,onPick:result=>report(result.summary)"
    },
    FilterBar: {
      initial: 'true',
      props:
        "filters:value ? [{id:'owner',label:'Owner, Me'}]:[], resultCount:value?1:3,totalCount:3,onRemove:()=>set(false),onClear:()=>set(false)"
    },
    MenuList: react
      ? {
          imports: ',MenuListItem',
          props:
            "'aria-label':'File',children:['Open','Save'].map(name=>h(MenuListItem,{key:name,onClick:()=>report(name+' selected.')},name))"
        }
      : {
          props:
            "ariaLabel:'File',items:[{id:'Open',label:'Open'},{id:'Save',label:'Save'}],onSelect:id=>report(id+' selected.')"
        },
    PresenceGroup: {
      props:
        "people:[{id:'jo',name:'Jo Lin',state:'Editing'},{id:'ada',name:'Ada Perez',state:'Viewing'}],connection:'connected',lastUpdated:'12:00'"
    },
    Table: {
      imports: ',TableHead,TableBody,TableRow,TableHeadCell,TableDataCell',
      props:
        "'aria-label':'Files',children:[h(TableHead,{key:'head'},h(TableRow,null,h(TableHeadCell,null,'Name'))),h(TableBody,{key:'body'},h(TableRow,null,h(TableDataCell,null,'Letter.txt')))]"
    },
    Tabs: {
      initial: "'general'",
      props:
        "ariaLabel:'Printer',value,onChange:set,items:[{value:'general',label:'General',panel:'Print in color.'},{value:'paper',label:'Paper',panel:'A4, portrait.'}]"
    },
    TokenField: {
      initial: "{query:'',people:[]}",
      type: '{query:string;people:PersonRef[]}',
      imports: app === 'angular' ? ',type PersonRef' : '',
      props: `query:value.query,value:value.people,suggestions:[{id:'ada',name:'Ada Perez',team:'Design',email:'ada@example.org'},{id:'sam',name:'Sam Lee',team:'Legal',email:'sam@example.org'}].filter(person=>person.name.toLowerCase().includes(value.query.toLowerCase())),onQueryChange:query=>set({query}),onChange:people=>set({people})`
    },
    Tooltip: {
      props: `text:'Press F1 for help',${react ? 'children' : 'trigger'}:'Help'`
    },
    TransferQueue: {
      initial: 'true',
      props:
        "items:value?[{id:'a',name:'Ticket.pdf',attemptId:1,phase:'queued'}]:[],onAction:()=>{set(false);report('Ticket.pdf removed.')}"
    },
    VersionCompare: {
      initial: '50',
      props: `reveal:value,onRevealChange:set,description:'The ticket changed from teal to navy.',before:{label:'Local',src:'${ticket('teal')}',alt:'Teal ticket',width:240,height:120},after:{label:'Shared',src:'${ticket('navy')}',alt:'Navy ticket',width:240,height:120}`
    }
  };
  if (!entries[name]) throw new Error('Missing example for ' + name);
  return entries[name];
}

function tabView(app) {
  if (app === 'react')
    return `return h('div',null,
    h(Tabs,{value,onChange:set,'aria-label':'Printer'},
    h(Tab,{id:'general',value:'general','aria-controls':'general-panel'},'General'),
    h(Tab,{id:'paper',value:'paper','aria-controls':'paper-panel'},'Paper')),
    h(TabBody,{id:'general-panel',role:'tabpanel','aria-labelledby':'general',hidden:value!=='general'},'Print in color.'),
    h(TabBody,{id:'paper-panel',role:'tabpanel','aria-labelledby':'paper',hidden:value!=='paper'},'A4, portrait.'));`;
  return `return h('div',null,[
    h(Tabs,{modelValue:value,'onUpdate:modelValue':set,'aria-label':'Printer'},()=>[
    h(Tab,{value:'general',id:'general',panelId:'general-panel'},()=>'General'),
    h(Tab,{value:'paper',id:'paper',panelId:'paper-panel'},()=>'Paper')]),
    h(TabBody,{id:'general-panel',tabId:'general',selected:value==='general'},()=>'Print in color.'),
    h(TabBody,{id:'paper-panel',tabId:'paper',selected:value==='paper'},()=>'A4, portrait.')]);`;
}

function source(app, { name, slug }, data, reports) {
  const { initial, props, imports = '', type } = data;
  const special = name === 'Tabs' || name === 'NumberInput';
  const prefix = {
    html: 'mount',
    vue: '',
    react: '',
    angular: 'connect',
    solid: 'create',
    svelte: 'attach'
  }[app];
  const component =
    prefix +
    name +
    (name === 'DatePicker'
      ? 'WithNativeMonth'
      : app === 'solid' && special
        ? 'Ref'
        : '');
  const path =
    'kit95/' +
    slug +
    '/' +
    (app === 'html' ? 'dom' : app) +
    (app === 'svelte' && special ? '/attachment' : '');
  const tabs = name === 'Tabs' && (app === 'react' || app === 'vue');
  const entry = `import {${component}${imports}${tabs ? ',Tab,TabBody' : ''}} from '${path}';`;
  const report = reports
    ? `function report(message${app === 'angular' ? ':string' : ''}){document.querySelector('output')${app === 'angular' ? '!' : ''}.textContent=message;}`
    : '';
  const host = "document.querySelector('app-root')";
  const options = `{${props}}`;
  const update = type ? '({...value,...next})' : 'next';
  switch (app) {
    case 'html':
      return `${entry}
        ${report}
        ${
          initial
            ? `let value=${initial};
        function set(next){value=${update}; control.update(options());}
        function options(){return ${options};}`
            : ''
        }
        const control=${component}(${host},${initial ? 'options()' : options});`;
    case 'react':
      return `${entry}
        import {createElement as h${initial ? ',useState' : ''}} from 'react';
        import {createRoot} from 'react-dom/client';
        ${report}
        function Demo(){
          ${initial ? `const [value,${type ? 'patch' : 'set'}]=useState(${initial});` : ''}
          ${type ? 'const set=next=>patch(previous=>({...previous,...next}));' : ''}
          ${tabs ? tabView(app) : `return h(${component},${options});`}
        }
        createRoot(${host}).render(h(Demo));`;
    case 'vue':
      return `${entry}
        import {createApp,h${initial ? ',shallowRef' : ''}} from 'vue';
        ${report}
        ${
          initial
            ? `const state=shallowRef(${initial});
        const set=next=>{state.value=${type ? '({...state.value,...next})' : 'next'};};`
            : ''
        }
        createApp({render(){
          ${initial ? 'const value=state.value;' : ''}
          ${tabs ? tabView(app) : `return h(${component},${special ? options : `{options:${options}}`});`}
        }}).mount(${host});`;
    case 'angular':
      return `${entry}
        import {Component,ElementRef,inject,signal} from '@angular/core';
        import {bootstrapApplication} from '@angular/platform-browser';
        ${report}
        @Component({selector:'app-root',template:''})
        class Demo {
          constructor(){
            const host=signal(inject<ElementRef<HTMLElement>>(ElementRef));
            ${
              initial
                ? `const state=signal${type ? '<' + type + '>' : ''}(${initial});
            const set=${type ? '(patch:Partial<' + type + '>)=>state.update(previous=>({...previous,...patch}))' : 'state.set'};`
                : ''
            }
            ${component}(host,()=>{${initial ? 'const value=state();' : ''}return ${options};});
          }
        }
        void bootstrapApplication(Demo);`;
    case 'solid':
      return `${entry}
        import {createRoot${initial ? ',createSignal' : ''}} from 'solid-js';
        ${report}
        createRoot(()=>{
          ${initial ? `const [state,${type ? 'patch' : 'set'}]=createSignal(${initial});` : ''}
          ${type ? 'const set=next=>patch(previous=>({...previous,...next}));' : ''}
          const connect=${component}(()=>{${initial ? 'const value=state();' : ''}return ${options};});
          connect(${host});
        });`;
    case 'svelte':
      return `<script>${entry}
        ${report}
        ${
          initial
            ? `let value=$state.raw(${initial});
        const set=next=>{value=${update};};`
            : ''
        }
        const connect=${component}(()=> (${options}));
        </script>
        <div {@attach connect}></div>`;
  }
}

export async function example(app, control) {
  const extension =
    app === 'svelte' ? 'svelte' : app === 'angular' ? 'ts' : 'js';
  const file = control.name + '.' + extension;
  const data = sample(control.name, app);
  const reports = data.props.includes('report(');
  const { code, errors } = await format(
    file,
    source(app, control, data, reports),
    {
      singleQuote: true,
      semi: true,
      trailingComma: 'none',
      printWidth: 64
    }
  );
  if (errors.length) throw new Error(file + ' ' + JSON.stringify(errors));
  return { file, code, reports };
}
