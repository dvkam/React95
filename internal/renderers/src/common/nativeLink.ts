import { attribute } from './native';

export type LinkOptions = {
  href?: string;
  hrefLang?: string;
  download?: boolean | string;
  ping?: string;
  referrerPolicy?: ReferrerPolicy;
  rel?: string;
  target?: string;
};

export function linkAttributes(
  node: HTMLElement,
  options: LinkOptions,
  disabled = false
) {
  attribute(node, 'href', disabled ? undefined : options.href);
  attribute(node, 'hreflang', options.hrefLang);
  attribute(node, 'ping', options.ping);
  attribute(node, 'referrerpolicy', options.referrerPolicy);
  attribute(node, 'rel', options.rel);
  attribute(node, 'target', options.target);
  const { download } = options;
  attribute(
    node,
    'download',
    download === true ? '' : download === false ? undefined : download
  );
}
