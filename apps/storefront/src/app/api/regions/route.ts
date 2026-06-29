import { NextRequest, NextResponse } from "next/server";
import {
  getAllProvinces,
  getRegenciesOfProvinceName,
  getDistrictsOfCityCode,
  getVillagesOfDistrictCode,
  type City,
  type District,
  type Province,
  type Village,
} from "indonesia-nodejs";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") ?? "provinsi";
  const query = req.nextUrl.searchParams.get("q")?.trim().toLocaleLowerCase("id") ?? "";
  if (query.length < 2) return NextResponse.json({ items: [] });

  try {
    let rows: Array<Province | City | District | Village> = [];
    if (type === "provinsi") {
      rows = await getAllProvinces();
    } else {
      const province = req.nextUrl.searchParams.get("province") ?? "";
      const cities = province ? await getRegenciesOfProvinceName(province) : [];
      if (type === "kota") {
        rows = cities;
      } else {
        const cityName = req.nextUrl.searchParams.get("city") ?? "";
        const city = cities.find((item) => item.name.toLocaleLowerCase("id") === cityName.toLocaleLowerCase("id"));
        const districts = city ? await getDistrictsOfCityCode(city.code) : [];
        if (type === "kecamatan") {
          rows = districts;
        } else {
          const districtName = req.nextUrl.searchParams.get("district") ?? "";
          const district = districts.find((item) => item.name.toLocaleLowerCase("id") === districtName.toLocaleLowerCase("id"));
          rows = district ? await getVillagesOfDistrictCode(district.code) : [];
        }
      }
    }

    return NextResponse.json({
      items: rows
        .filter((row) => row.name.toLocaleLowerCase("id").includes(query))
        .slice(0, 30)
        .map((row) => ({ value: row.name })),
    });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
