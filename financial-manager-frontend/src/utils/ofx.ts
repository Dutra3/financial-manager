export interface OfxTransaction {
    fitId: string;
    name: string;
    trnType: string;
    description: string;
    amount: number;
    date: string;
}

const tagValue = (block: string, tag: string) => {
    const match = block.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
    return match ? match[1].trim() : "";
};

const parseAmount = (raw: string) => {
    const normalized = raw.includes(",") && !raw.includes(".") ? raw.replace(",", ".") : raw.replace(/,/g, "");
    return Number(normalized);
};

const parseDate = (raw: string) => {
    const m = raw.match(/^(\d{4})(\d{2})(\d{2})/);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
};

// Handles both OFX 1.x (SGML, unclosed tags) and 2.x (XML).
export const parseOfx = (text: string): OfxTransaction[] => {
    const blocks = text.split(/<STMTTRN>/i).slice(1);
    return blocks.flatMap((chunk) => {
        const block = chunk.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];
        const amount = parseAmount(tagValue(block, "TRNAMT"));
        const date = parseDate(tagValue(block, "DTPOSTED"));
        if (!Number.isFinite(amount) || amount === 0 || !date) return [];
        const name = tagValue(block, "NAME");
        const memo = tagValue(block, "MEMO");
        return [{
            fitId: tagValue(block, "FITID"),
            trnType: tagValue(block, "TRNTYPE"),
            name: name || memo || "Imported transaction",
            description: name ? memo : "",
            amount,
            date,
        }];
    });
};

// Brazilian banks often export OFX as windows-1252 instead of UTF-8.
export const decodeOfx = (buffer: ArrayBuffer) => {
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
        return new TextDecoder("windows-1252").decode(buffer);
    }
};
