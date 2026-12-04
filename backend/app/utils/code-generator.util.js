const MongoDB = require("./mongodb.util");

/**
 * Generates the next zero-padded business code (e.g. DG0001, NV001, NXB001, TL001, KE001, S0001)
 * by scanning the highest numeric suffix currently in the collection.
 */
async function generateNextCode(collectionName, fieldName, prefix, padLength) {
    const col = MongoDB.collection(collectionName);
    const regex = new RegExp(`^${prefix}(\\d+)$`);

    const docs = await col
        .find({ [fieldName]: { $regex: regex } }, { projection: { [fieldName]: 1 } })
        .toArray();

    let maxNumber = 0;
    for (const doc of docs) {
        const value = doc[fieldName];
        if (typeof value === "string") {
            const match = value.match(regex);
            if (match) {
                const num = parseInt(match[1], 10);
                if (!Number.isNaN(num) && num > maxNumber) {
                    maxNumber = num;
                }
            }
        }
    }

    const nextNumber = maxNumber + 1;
    return `${prefix}${String(nextNumber).padStart(padLength, "0")}`;
}

/**
 * Inserts a document that includes an auto-generated code, retrying on duplicate code races (E11000).
 */
async function insertWithGeneratedCode({
    collectionName,
    fieldName,
    prefix,
    padLength,
    buildDoc,
    maxAttempts = 5,
}) {
    const col = MongoDB.collection(collectionName);
    let lastError = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const code = await generateNextCode(collectionName, fieldName, prefix, padLength);
        const doc = buildDoc(code);
        try {
            const result = await col.insertOne(doc);
            return { ...doc, _id: result.insertedId };
        } catch (err) {
            const isDuplicateCode =
                err?.code === 11000 &&
                (err?.keyPattern?.[fieldName] || String(err?.message || "").includes(fieldName));
            if (isDuplicateCode) {
                lastError = err;
                continue;
            }
            throw err;
        }
    }

    throw lastError || new Error(`Không thể sinh mã duy nhất cho ${fieldName}`);
}

/**
 * Escapes special RegExp characters for safe case-insensitive text search.
 */
function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Looks up a document by either MongoDB ObjectId or business code field.
 */
async function findByIdOrCode(collectionName, idOrCode, codeField, extraFilter = {}) {
    if (!idOrCode) return null;
    const col = MongoDB.collection(collectionName);
    const trimmed = String(idOrCode).trim();

    const orConditions = [{ [codeField]: trimmed }];
    if (MongoDB.isValidObjectId(trimmed)) {
        orConditions.unshift({ _id: MongoDB.toObjectId(trimmed) });
    }

    return col.findOne({
        ...extraFilter,
        $or: orConditions,
    });
}

module.exports = {
    generateNextCode,
    insertWithGeneratedCode,
    escapeRegex,
    findByIdOrCode,
};
