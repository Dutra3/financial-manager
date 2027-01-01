import { describe, it, expect } from "vitest";
import { parseOfx, decodeOfx } from "./ofx";

const sgml = `OFXHEADER:100
DATA:OFXSGML

<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261110120000[-3:BRT]
<TRNAMT>-45,90
<FITID>abc1
<MEMO>PADARIA CENTRAL
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261105
<TRNAMT>5000.00
<FITID>abc2
<NAME>Salary
<MEMO>Monthly pay
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

describe("parseOfx", () => {
    it("parses SGML transactions with signed amounts, dates and names", () => {
        expect(parseOfx(sgml)).toEqual([
            { fitId: "abc1", name: "PADARIA CENTRAL", trnType: "DEBIT", description: "", amount: -45.9, date: "2026-11-10" },
            { fitId: "abc2", name: "Salary", trnType: "CREDIT", description: "Monthly pay", amount: 5000, date: "2026-11-05" },
        ]);
    });

    it("parses XML style closed tags", () => {
        const xml = "<STMTTRN><DTPOSTED>20260101</DTPOSTED><TRNAMT>-10.00</TRNAMT><FITID>x</FITID><NAME>Coffee</NAME></STMTTRN>";
        expect(parseOfx(xml)).toEqual([{ fitId: "x", name: "Coffee", trnType: "", description: "", amount: -10, date: "2026-01-01" }]);
    });

    it("skips entries without a valid amount or date", () => {
        expect(parseOfx("<STMTTRN><DTPOSTED>bad<TRNAMT>-1</STMTTRN><STMTTRN><DTPOSTED>20260101<TRNAMT>0</STMTTRN>")).toEqual([]);
    });
});

describe("decodeOfx", () => {
    it("falls back to windows-1252 when the file is not valid UTF-8", () => {
        const bytes = new Uint8Array([0x41, 0xe7, 0xe3, 0x6f]); // "Ação" in latin1
        expect(decodeOfx(bytes.buffer)).toBe("Ação");
    });
});
