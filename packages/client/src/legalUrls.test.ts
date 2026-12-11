import {
  CONSENT_URL,
  LEGAL_CONTACT_EMAIL,
  LEGAL_OPERATOR_NAME,
  PRIVACY_POLICY_URL,
  TERMS_URL,
  WEB_APP_BASE_URL,
} from "./legalUrls";

describe("legalUrls", () => {
  it("pins the production legal values (#200)", () => {
    expect(WEB_APP_BASE_URL).toBe("https://memorize-ivory.vercel.app");
    expect(PRIVACY_POLICY_URL).toBe("https://memorize-ivory.vercel.app/privacy");
    expect(TERMS_URL).toBe("https://memorize-ivory.vercel.app/terms");
    expect(CONSENT_URL).toBe("https://memorize-ivory.vercel.app/privacy/consent");
    expect(LEGAL_OPERATOR_NAME).toBe("Stephen Sorensen");
    expect(LEGAL_CONTACT_EMAIL).toBe("shuoink+emindraylegal@gmail.com");
  });
});
