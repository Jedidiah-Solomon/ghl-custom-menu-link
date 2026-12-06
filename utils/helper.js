import crypto from "crypto";
import { validationResult } from "express-validator";
import { adminFirestore } from "../config/firebase-admin.js";

const generateSecretKey = () => {
  const secretKey = crypto.randomBytes(32).toString("hex");

  console.log(`Your secret key: ${secretKey}`);

  return secretKey;
};

const timeNow = () => {
  let now = new Date();
  return now.toLocaleString();
};

const getValidKey = (jvnSecretKey) => {
  const key = Buffer.from(jvnSecretKey, "hex");
  if (key.length !== 32) {
    throw new Error("Invalid key length. Expected 32 bytes.");
  }
  return key;
};

const encryptPaymentKey = (paymentKey, jvnSecretKey) => {
  const iv = crypto.randomBytes(12);
  const validKey = getValidKey(jvnSecretKey);
  const cipher = crypto.createCipheriv("aes-256-gcm", validKey, iv);

  let encryptedKey = cipher.update(paymentKey, "utf8", "hex");
  encryptedKey += cipher.final("hex");

  const authTag = cipher.getAuthTag().toString("hex");

  return {
    encryptedKey,
    iv: iv.toString("hex"),
    authTag,
  };
};

const decryptPaymentKey = (encryptedData, jvnSecretKey) => {
  const { encryptedKey, iv, authTag } = encryptedData;

  const validKey = getValidKey(jvnSecretKey);

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    validKey,
    Buffer.from(iv, "hex"),
  );
  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  let decryptedKey = decipher.update(encryptedKey, "hex", "utf8");
  decryptedKey += decipher.final("utf8");

  return decryptedKey;
};

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json({ message: "Invalid input", errors: errors.array() });
  }
  next();
};

const getCompanyAccessToken = async (companyId) => {
  if (!companyId || typeof companyId !== "string" || companyId.trim() === "") {
    throw new Error("Valid company ID is required");
  }

  try {
    const docRef = adminFirestore.doc(`companyAccessTokens/${companyId}`);
    const doc = await docRef.get();

    if (!doc.exists) {
      throw new Error("No token data found for this company");
    }

    const tokenData = doc.data();
    const encryptionKey = process.env.JVN_ENCRYPTION_SECRET_KEY;

    if (
      !tokenData.accessToken ||
      !tokenData.accessTokenIv ||
      !tokenData.accessTokenAuthTag
    ) {
      throw new Error("Invalid token data structure");
    }

    const decryptedAccessToken = decryptPaymentKey(
      {
        encryptedKey: tokenData.accessToken,
        iv: tokenData.accessTokenIv,
        authTag: tokenData.accessTokenAuthTag,
      },
      encryptionKey,
    );

    return {
      accessToken: decryptedAccessToken,
      companyId: companyId,
      expiresIn: tokenData.expiresIn,
      tokenType: tokenData.tokenType,
    };
  } catch (error) {
    console.error(
      `Error getting access token for company ${companyId}:`,
      error.message,
    );
    throw error;
  }
};

export {
  generateSecretKey,
  timeNow,
  encryptPaymentKey,
  decryptPaymentKey,
  handleValidationErrors,
  getCompanyAccessToken,
};
