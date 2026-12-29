export const apps = [
  { id: 'html', name: 'HTML', files: ['controls/main.ts'] },
  { id: 'react', name: 'React', files: ['controls/main.tsx'] },
  { id: 'vue', name: 'Vue', files: ['src/Artwork.vue', 'src/controls.ts'] },
  {
    id: 'angular',
    name: 'Angular',
    files: ['src/controls.ts', 'src/controls.css']
  },
  { id: 'solid', name: 'Solid', files: ['src/controls.tsx'] },
  {
    id: 'svelte',
    name: 'Svelte',
    files: ['src/Artwork.svelte', 'src/controls.ts']
  }
] as const;

export function artworkFiles(app: { id: string; files: readonly string[] }) {
  return [...app.files, 'controls/index.html']
    .map(path => app.id + '/' + path)
    .concat([
      'shared/artwork.ts',
      'shared/people.ts',
      'shared/print.ts',
      'shared/artwork.css'
    ]);
}
