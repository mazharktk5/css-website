import VerifyClient from "./VerifyClient";

export const metadata = {
    title: "Verify Certificate | CSS Society UoP",
    robots: { index: false, follow: false },
};

export default async function VerifyPage({ params }) {
    const { code } = await params;
    return <VerifyClient code={code} />;
}
