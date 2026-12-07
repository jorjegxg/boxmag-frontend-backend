"use client";

import Image from "next/image";
import Link from "@/app/i18n/navigation";
import { FaMapMarkerAlt, FaPhoneAlt, FaFax, FaEnvelope, FaGlobe } from "react-icons/fa";
import { FaFacebookF, FaInstagram } from "react-icons/fa6";
import { useLanguage } from "../../i18n/language-context";
import { siteEmails } from "../../../lib/site-emails";

/** Social profiles are shown only once their URLs are configured in .env. */
const SOCIAL_LINKS = [
  {
    href: process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() ?? "",
    label: "Facebook",
    Icon: FaFacebookF,
  },
  {
    href: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() ?? "",
    label: "Instagram",
    Icon: FaInstagram,
  },
].filter((link) => link.href.startsWith("https://"));

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="w-full bg-[#f36a45] text-white ">
      <div className="mx-auto px-6 md:pl-48 lg:pl-64 lg:pr-20 pt-10 pb-6 relative overflow-hidden">
        {/* Lion illustration on the left; content is padded past it so text never overlaps */}
        <div className="absolute inset-y-0 left-0 hidden md:block w-40 lg:w-56 opacity-80 pointer-events-none select-none">
          <Image
            src="/svgs/footer_lion.svg"
            alt="Lion illustration"
            fill
            className="object-cover"
          />
        </div>

        {/* Columns */}
        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-10 lg:gap-16">
          {/* Store information */}
          <div className="space-y-3 text-sm lg:text-base">
            <h3 className="font-bold tracking-wide uppercase">
              {t("footer.storeInformation")}
            </h3>
            <div className="flex items-start gap-2">
              <FaMapMarkerAlt className="mt-0.5" />
              <span>
                <span className="block font-semibold">REKO PACKAGING</span>
                Stefan cel Mare 131 Street,
                <br />
                RO-725400 - Radauti, Suceava
              </span>
            </div>
            <Link
              href="tel:+40799553345"
              className="flex items-center gap-2 hover:underline"
            >
              <FaPhoneAlt />
              <span>+40 799 553 345</span>
            </Link>
            <Link
              href="tel:+40230565997"
              className="flex items-center gap-2 hover:underline"
            >
              <FaFax />
              <span>+40 230 565 997</span>
            </Link>
            {siteEmails.info ? (
              <Link
                href={`mailto:${siteEmails.info}`}
                className="flex items-center gap-2 hover:underline"
              >
                <FaEnvelope className="shrink-0" />
                <span>
                  <span className="font-semibold">{t("footer.emailInfo")}: </span>
                  {siteEmails.info}
                </span>
              </Link>
            ) : null}
            {siteEmails.b2b ? (
              <Link
                href={`mailto:${siteEmails.b2b}`}
                className="flex items-center gap-2 hover:underline"
              >
                <FaEnvelope className="shrink-0" />
                <span>
                  <span className="font-semibold">{t("footer.emailB2b")}: </span>
                  {siteEmails.b2b}
                </span>
              </Link>
            ) : null}
            {siteEmails.orders ? (
              <Link
                href={`mailto:${siteEmails.orders}`}
                className="flex items-center gap-2 hover:underline"
              >
                <FaEnvelope className="shrink-0" />
                <span>
                  <span className="font-semibold">{t("footer.emailOrders")}: </span>
                  {siteEmails.orders}
                </span>
              </Link>
            ) : null}
            <a
              href="https://rekopackaging.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:underline"
            >
              <FaGlobe className="shrink-0" />
              <span>
                <span className="font-semibold">{t("footer.presentationWebsite")}: </span>
                rekopackaging.com
              </span>
            </a>
          </div>

          {/* Our company */}
          <div className="space-y-2 text-sm lg:text-base">
            <h3 className="font-bold tracking-wide uppercase">{t("footer.ourCompany")}</h3>
            <ul className="space-y-1">
              <li>
                <Link href="/" className="hover:underline">
                  {t("footer.home")}
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:underline">
                  {t("footer.shop")}
                </Link>
              </li>
              <li>
                <Link href="/boxesfefco" className="hover:underline">
                  {t("footer.fefcoBoxes")}
                </Link>
              </li>
              <li>
                <Link href="/corrugated-envelopes" className="hover:underline">
                  {t("footer.envelopes")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:underline">
                  {t("footer.aboutUs")}
                </Link>
              </li>
              <li>
                <Link href="/regulations" className="hover:underline">
                  {t("footer.regulations")}
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:underline">
                  {t("footer.privacyPolicy")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer service */}
          <div className="space-y-2 text-sm lg:text-base">
            <h3 className="font-bold tracking-wide uppercase">
              {t("footer.customerService")}
            </h3>
            <ul className="space-y-1">
              <li>
                <Link href="/how-to-buy" className="hover:underline">
                  {t("footer.howToBuy")}
                </Link>
              </li>
              <li>
                <Link href="/delivery" className="hover:underline">
                  {t("footer.deliveryOfGoods")}
                </Link>
              </li>
              <li>
                <Link
                  href="/complaints-and-returns"
                  className="hover:underline"
                >
                  {t("footer.complaintsReturns")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:underline">
                  {t("footer.contactUs")}
                </Link>
              </li>
            </ul>
            {SOCIAL_LINKS.length > 0 ? (
              <div className="flex gap-3 pt-3">
                {SOCIAL_LINKS.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:opacity-80"
                  >
                    <Icon />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="w-full bg-[#cf5330] py-3 text-center text-xs lg:text-sm text-white">
        {t("footer.copyright")}© {new Date().getFullYear()} BOXMAG
      </div>
    </footer>
  );
}
