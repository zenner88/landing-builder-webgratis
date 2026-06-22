import type { GetServerSideProps } from "next";

type Props = Record<string, never>;

export const getServerSideProps: GetServerSideProps<Props> = async (ctx) => {
  const id = ctx.params?.id;
  if (typeof id !== "string") return { notFound: true };

  return {
    redirect: {
      destination: `/admin/pages/${id}/edit`,
      permanent: false,
    },
  };
};

export default function LegacyEditRedirect() {
  return null;
}
