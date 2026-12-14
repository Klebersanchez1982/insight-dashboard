import { describe, expect, it } from "vitest";
import { clientIp, ipPermitido } from "../../supabase/functions/_shared/allowed-ips";

const reqWith = (headers: Record<string, string>) => new Request("https://example.com", { headers });

describe("clientIp e ipPermitido", () => {
  it("usa sb-forwarded-for quando a chamada passa pelo proxy Cloudflare Worker", () => {
    const ip = clientIp(reqWith({
      "cf-connecting-ip": "2a06:98c0:3600::103",
      "sb-forwarded-for": "45.230.209.12",
    }));
    expect(ip).toBe("45.230.209.12");
    expect(ipPermitido(ip)).toBe(true);
  });

  it("ignora sb-forwarded-for falsificado quando a chamada não vem do proxy", () => {
    const ip = clientIp(reqWith({
      "cf-connecting-ip": "198.51.100.7",
      "sb-forwarded-for": "45.230.209.12",
    }));
    expect(ip).toBe("198.51.100.7");
    expect(ipPermitido(ip)).toBe(false);
  });

  it("aceita chamada direta de um IP autorizado", () => {
    const ip = clientIp(reqWith({ "cf-connecting-ip": "45.230.209.12" }));
    expect(ip).toBe("45.230.209.12");
    expect(ipPermitido(ip)).toBe(true);
  });
});