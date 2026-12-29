export type MountedControl<Options> = {
  update: (options: Options) => void;
  destroy: () => void;
};

export type MountControl<Options> = (
  host: HTMLElement,
  options: Options
) => MountedControl<Options>;

// Read the mount's options before inferring from an initial snapshot.
// A later update can supply props omitted on the first render.
export type AdapterOptions<Mount extends MountControl<never>> = NonNullable<
  Parameters<Mount>[1]
>;
