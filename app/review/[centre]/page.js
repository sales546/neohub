import { REVIEW_CENTRES } from "@/lib/reviews";
import { constructMetadata } from "@/lib/seo/metadata";
import ReviewForm from "./ReviewForm";

export const dynamicParams = false;
export const generateStaticParams = () => REVIEW_CENTRES.map((c) => ({ centre: c.slug }));

const find = async (params) => {
  const { centre } = await params;
  return REVIEW_CENTRES.find((c) => c.slug === centre);
};

export async function generateMetadata({ params }) {
  const c = await find(params);
  return constructMetadata({ title: `Review NeoHub ${c.name}`, description: `Share your experience of NeoHub ${c.name} on Google.`, canonical: `/review/${c.slug}`, noIndex: true });
}

export default async function ReviewPage({ params }) {
  return <ReviewForm centre={await find(params)} />;
}
