declare module '*.png' {
  const value: string;
  export = value;
}

declare module '*.woff2' {
  const value: string;
  export = value;
}

declare module '*.css?raw' {
  const value: string;
  export default value;
}
