import { createRequire } from 'node:module';
import { join } from 'node:path';

// Link the installed Angular libraries at build time. Loading @angular/compiler
// in the browser would charge its entire transfer to the first preview.
export function angularConfig(root) {
  const local = createRequire(join(root, 'entry.js'));
  const linker = local.resolve('@angular/compiler-cli/linker/babel');
  const { transformAsync } = createRequire(linker)('@babel/core');
  const plugin = local(linker).default;
  return {
    define: {
      ngDevMode: 'false',
      ngJitMode: 'false',
      ngI18nClosureMode: 'false'
    },
    plugins: [
      {
        name: 'link-angular',
        async transform(source, filename) {
          if (
            !filename.includes('/@angular/') ||
            !source.includes('ɵɵngDeclare')
          )
            return;
          const { code } = await transformAsync(source, {
            filename,
            configFile: false,
            babelrc: false,
            plugins: [plugin]
          });
          return code;
        }
      }
    ]
  };
}
