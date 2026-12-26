import styledImport from 'styled-components';

const styled: typeof styledImport =
  typeof styledImport === 'function'
    ? styledImport
    : (styledImport as unknown as { default: typeof styledImport }).default;

export default styled;
