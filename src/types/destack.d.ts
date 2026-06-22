declare module "*.css" {}

declare module "destack" {
  import type { ComponentType } from "react";

  export const ContentProvider: ComponentType<{
    data?: Array<{ name: string; content: string }>;
    standaloneServer?: boolean;
  }>;
  export const ContentProviderReact: ComponentType;
}

declare module "destack/build/server" {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type AnyFn = (...args: any[]) => any;
  export const loadData: (route: string, ext: string) => Promise<string>;
  export const updateData: (route: string, ext: string, data: string) => Promise<void>;
  export const uploadFiles: AnyFn;
  export const handleEditor: AnyFn;
  export const getStaticProps: () => Promise<{ props: { data: unknown } }>;
  export const config: { api: { bodyParser: false } };
}
