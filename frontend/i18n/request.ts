import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import idMessages from "../messages/id.json";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  // Validate that the incoming locale is supported
  if (!locale || !routing.locales.includes(locale as "id")) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: idMessages,
  };
});

