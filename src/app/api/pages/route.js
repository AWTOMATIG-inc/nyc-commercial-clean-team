import { db_connect } from "@/database";
import { PageModel } from "@/database/models/pageModel";
import { normalizeFaqs } from "@/utility/pageFaqs";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request) {
  const formData = await request.formData();
  const pageValues = Object.fromEntries(formData);
  // {pageName,title,subTitle,shortDescription,contentTitle,contentBody,facilities,stats,features,bannerImage}
 const pageName=pageValues?.pageName
  if (
    String(pageValues?.contentTitle ?? "").trim().length > 70 ||
    String(pageValues?.contentBody ?? "").trim().length > 2000
  ) {
    return NextResponse.json(
      { error: "Content heading max 70 and body max 2000 characters" },
      { status: 400 },
    );
  }
  const { faqs: _rawFaqs, ...otherValues } = pageValues;
  const createValues = { ...otherValues };
  if ("faqs" in pageValues) {
    const { faqs, error } = normalizeFaqs(pageValues.faqs);
    if (error) return NextResponse.json({ error }, { status: 400 });
    if (faqs.length) createValues.faqs = faqs;
  }
  try {
    await db_connect();
    // const pageData=false
    const isExistPage=await PageModel.findOne({pageName})
    if (isExistPage) {
      return NextResponse.json(
        { error: " Change Page Name, This Page is already Exist!" },
        { status: 400 },
      );
    }
    const pageData = await PageModel.create({
      ...createValues,
      features: JSON.parse(pageValues?.features),
      stats: JSON.parse(pageValues?.stats),
      facilities: JSON.parse(pageValues?.facilities),
    });

    if (!pageData) {
      return NextResponse.json(
        { error: "Page creation failed" },
        { status: 500 },
      );
    }

    const paths = ["/", "/dashboard/pages"];
    paths.forEach((p) => revalidatePath(p));
    return NextResponse.json(pageData, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const query = Object.fromEntries(searchParams);
  const page = Number(query?.page) || 1;
  const limit = Number(query?.limit) || 10;
  const skip = (page - 1) * limit;
  let searchQuery = {};
  // Search across all pages by page name, title or the ID shown in the dashboard.
  const rawSearch = (query.search || query.title || "")
    .trim()
    .replace(/^#?NYC-/i, "")
    .slice(0, 100);
  if (rawSearch) {
    const escaped = rawSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    searchQuery.$or = [
      { pageName: { $regex: escaped, $options: "i" } },
      { title: { $regex: escaped, $options: "i" } },
      {
        $expr: {
          $regexMatch: {
            input: { $toString: "$_id" },
            regex: escaped,
            options: "i",
          },
        },
      },
    ];
  }
  try {
    await db_connect();
    const pageFilterData = await PageModel.find(searchQuery)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await PageModel.countDocuments(searchQuery);
    const overall = rawSearch ? await PageModel.countDocuments() : total;
    const PageData = {
      success: true,
      data: pageFilterData,
      overall,
      pagination: {
        page: page,
        limit: limit,
        total: total,
        totalPages: Math.ceil(total / limit),
      },
      message: "All Page fetched successfully",
    };
    return NextResponse.json(PageData, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
