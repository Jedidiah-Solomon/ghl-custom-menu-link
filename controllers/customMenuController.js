import axios from "axios";
import { getCompanyAccessToken } from "../utils/helper.js";

const API_BASE_URL = "https://services.leadconnectorhq.com/custom-menus";
const API_VERSION = "v3";

const OPEN_MODES = ["iframe", "new_tab", "current_tab"];
const USER_ROLES = ["all", "admin", "user"];
const FONT_FAMILIES = ["fab", "fas", "far"];
const VISIBILITY_FLAGS = [
  "showOnCompany",
  "showOnLocation",
  "showToAllLocations",
];

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim() !== "";

const validationError = (res, error) =>
  res.status(400).json({ message: "Validation failed", error });

const buildHeaders = (accessToken, withBody = false) => ({
  Accept: "application/json",
  Authorization: `Bearer ${accessToken}`,
  Version: API_VERSION,
  ...(withBody && { "Content-Type": "application/json" }),
});

const validateLocations = (locations) => {
  if (!Array.isArray(locations)) return "Locations must be an array";
  if (locations.some((loc) => !isNonEmptyString(loc))) {
    return "All location IDs must be non-empty strings";
  }
  return null;
};

const validateIcon = (icon, { requireFontFamily }) => {
  if (!icon || typeof icon !== "object" || !isNonEmptyString(icon.name)) {
    return "Icon must have a 'name' property";
  }
  if (requireFontFamily && !icon.fontFamily) {
    return "Icon must have both 'name' and 'fontFamily' properties";
  }
  if (icon.fontFamily && !FONT_FAMILIES.includes(icon.fontFamily)) {
    return `Icon fontFamily must be one of: ${FONT_FAMILIES.join(", ")}`;
  }
  return null;
};

const handleApiError = (res, error, fallbackMessage) => {
  const errorMessage = error.response?.data || error.message;
  const statusCode = error.response?.status || 500;
  console.error(`${fallbackMessage}:`, errorMessage);

  if (error.message?.includes("No token data found")) {
    return res.status(401).json({
      message: "Authentication failed",
      error: "Company access token not found. Please reconnect your account.",
    });
  }

  if (error.response?.data?.errors) {
    return res.status(statusCode).json({
      message: "API validation failed",
      errors: error.response.data.errors,
    });
  }

  return res.status(statusCode).json({
    message: fallbackMessage,
    error: errorMessage,
  });
};

export const createCustomMenu = async (req, res) => {
  const {
    companyId,
    title,
    url,
    icon,
    openMode,
    userRole,
    allowCamera,
    allowMicrophone,
    locations,
    showOnCompany,
    showOnLocation,
    showToAllLocations,
  } = req.body;

  if (!isNonEmptyString(companyId)) {
    return res.status(400).json({
      message: "Company ID is required and must be a non-empty string",
    });
  }

  if (!isNonEmptyString(title)) {
    return validationError(
      res,
      "Title is required and must be a non-empty string",
    );
  }

  if (!isNonEmptyString(url)) {
    return validationError(
      res,
      "URL is required and must be a non-empty string",
    );
  }

  try {
    new URL(url);
  } catch {
    return validationError(res, "URL must be a valid URL format");
  }

  const iconError = validateIcon(icon, { requireFontFamily: true });
  if (iconError) return validationError(res, iconError);

  const finalOpenMode = openMode || "iframe";
  const finalUserRole = userRole || "all";

  if (!OPEN_MODES.includes(finalOpenMode)) {
    return validationError(
      res,
      `openMode must be one of: ${OPEN_MODES.join(", ")}`,
    );
  }

  if (!USER_ROLES.includes(finalUserRole)) {
    return validationError(
      res,
      `userRole must be one of: ${USER_ROLES.join(", ")}`,
    );
  }

  const flags = {
    showOnCompany: showOnCompany ?? false,
    showOnLocation: showOnLocation ?? true,
    showToAllLocations: showToAllLocations ?? false,
  };

  for (const [key, value] of Object.entries(flags)) {
    if (typeof value !== "boolean") {
      return validationError(res, `${key} must be a boolean`);
    }
  }

  const finalLocations = locations ?? [];
  const locationsError = validateLocations(finalLocations);
  if (locationsError) return validationError(res, locationsError);

  if (
    flags.showOnLocation &&
    !flags.showToAllLocations &&
    finalLocations.length === 0
  ) {
    return validationError(
      res,
      "Provide at least one location ID, or set showToAllLocations to true",
    );
  }

  try {
    const { accessToken } = await getCompanyAccessToken(companyId);

    const requestBody = {
      title: title.trim(),
      url: url.trim(),
      icon: { name: icon.name.trim(), fontFamily: icon.fontFamily },
      ...flags,
      openMode: finalOpenMode,
      userRole: finalUserRole,
      locations: finalLocations.map((loc) => loc.trim()),
      ...(finalOpenMode === "iframe" && {
        allowCamera: !!allowCamera,
        allowMicrophone: !!allowMicrophone,
      }),
    };

    const response = await axios.post(`${API_BASE_URL}/`, requestBody, {
      headers: buildHeaders(accessToken, true),
    });

    return res.status(201).json(response.data);
  } catch (error) {
    return handleApiError(res, error, "Failed to create custom menu");
  }
};

export const listCustomMenus = async (req, res) => {
  const { companyId, locationId, skip, limit, query, showOnCompany } =
    req.query;

  if (!isNonEmptyString(companyId)) {
    return res.status(400).json({
      message: "Company ID is required and must be a non-empty string",
    });
  }

  const params = {};
  if (isNonEmptyString(locationId)) params.locationId = locationId.trim();
  if (isNonEmptyString(query)) params.query = query.trim();

  if (skip !== undefined) {
    const value = Number(skip);
    if (!Number.isInteger(value) || value < 0) {
      return validationError(res, "skip must be an integer >= 0");
    }
    params.skip = value;
  }

  if (limit !== undefined) {
    const value = Number(limit);
    if (!Number.isInteger(value) || value < 1) {
      return validationError(res, "limit must be an integer >= 1");
    }
    params.limit = value;
  }

  if (showOnCompany !== undefined) {
    if (!["true", "false"].includes(String(showOnCompany))) {
      return validationError(res, "showOnCompany must be true or false");
    }
    params.showOnCompany = String(showOnCompany) === "true";
  }

  try {
    const { accessToken } = await getCompanyAccessToken(companyId);

    const response = await axios.get(`${API_BASE_URL}/`, {
      headers: buildHeaders(accessToken),
      params,
    });

    return res.status(200).json(response.data);
  } catch (error) {
    return handleApiError(res, error, "Failed to fetch custom menus");
  }
};

export const getCustomMenuById = async (req, res) => {
  const { customMenuId } = req.params;
  const { companyId } = req.query;

  if (!isNonEmptyString(customMenuId)) {
    return res.status(400).json({
      message: "Custom Menu ID is required and must be a non-empty string",
    });
  }

  try {
    let token = req.headers.authorization?.split(" ")[1];

    if (isNonEmptyString(companyId)) {
      ({ accessToken: token } = await getCompanyAccessToken(companyId));
    }

    if (!token) {
      return res.status(400).json({
        message: "Provide a companyId query parameter or a Bearer token",
      });
    }

    const response = await axios.get(`${API_BASE_URL}/${customMenuId}`, {
      headers: buildHeaders(token),
    });

    return res.status(200).json(response.data);
  } catch (error) {
    return handleApiError(res, error, "Failed to fetch custom menu");
  }
};

export const updateCustomMenu = async (req, res) => {
  const { customMenuId } = req.params;
  const { companyId, ...updateData } = req.body;

  if (!isNonEmptyString(companyId)) {
    return res.status(400).json({
      message: "Company ID is required and must be a non-empty string",
    });
  }

  if (!isNonEmptyString(customMenuId)) {
    return res.status(400).json({
      message: "Custom Menu ID is required and must be a non-empty string",
    });
  }

  if (updateData.url !== undefined && updateData.url !== "") {
    try {
      new URL(updateData.url);
    } catch {
      return validationError(res, "URL must be a valid URL format");
    }
  }

  if (updateData.icon) {
    const iconError = validateIcon(updateData.icon, {
      requireFontFamily: false,
    });
    if (iconError) return validationError(res, iconError);
  }

  if (updateData.openMode && !OPEN_MODES.includes(updateData.openMode)) {
    return validationError(
      res,
      `openMode must be one of: ${OPEN_MODES.join(", ")}`,
    );
  }

  if (updateData.userRole && !USER_ROLES.includes(updateData.userRole)) {
    return validationError(
      res,
      `userRole must be one of: ${USER_ROLES.join(", ")}`,
    );
  }

  if (updateData.locations !== undefined) {
    const locationsError = validateLocations(updateData.locations);
    if (locationsError) return validationError(res, locationsError);
  }

  for (const key of VISIBILITY_FLAGS) {
    if (updateData[key] !== undefined && typeof updateData[key] !== "boolean") {
      return validationError(res, `${key} must be a boolean`);
    }
  }

  try {
    const { accessToken } = await getCompanyAccessToken(companyId);

    const allowMediaFlags =
      updateData.openMode === undefined || updateData.openMode === "iframe";

    const payload = {
      ...(isNonEmptyString(updateData.title) && {
        title: updateData.title.trim(),
      }),
      ...(isNonEmptyString(updateData.url) && { url: updateData.url.trim() }),
      ...(updateData.icon && {
        icon: {
          name: updateData.icon.name,
          ...(updateData.icon.fontFamily && {
            fontFamily: updateData.icon.fontFamily,
          }),
        },
      }),
      ...(typeof updateData.showOnCompany === "boolean" && {
        showOnCompany: updateData.showOnCompany,
      }),
      ...(typeof updateData.showOnLocation === "boolean" && {
        showOnLocation: updateData.showOnLocation,
      }),
      ...(typeof updateData.showToAllLocations === "boolean" && {
        showToAllLocations: updateData.showToAllLocations,
      }),
      ...(updateData.openMode && { openMode: updateData.openMode }),
      ...(updateData.userRole && { userRole: updateData.userRole }),
      ...(allowMediaFlags &&
        typeof updateData.allowCamera === "boolean" && {
          allowCamera: updateData.allowCamera,
        }),
      ...(allowMediaFlags &&
        typeof updateData.allowMicrophone === "boolean" && {
          allowMicrophone: updateData.allowMicrophone,
        }),
      ...(updateData.locations && {
        locations: updateData.locations.map((loc) => loc.trim()),
      }),
    };

    if (Object.keys(payload).length === 0) {
      return validationError(res, "No updatable fields were provided");
    }

    const response = await axios.put(
      `${API_BASE_URL}/${customMenuId}`,
      payload,
      {
        headers: buildHeaders(accessToken, true),
      },
    );

    return res.status(200).json(response.data);
  } catch (error) {
    return handleApiError(res, error, "Failed to update custom menu");
  }
};

export const deleteCustomMenu = async (req, res) => {
  const { customMenuId } = req.params;
  const { companyId } = req.body;

  if (!isNonEmptyString(companyId)) {
    return res.status(400).json({
      message: "Company ID is required and must be a non-empty string",
    });
  }

  if (!isNonEmptyString(customMenuId)) {
    return res.status(400).json({
      message: "Custom Menu ID is required and must be a non-empty string",
    });
  }

  try {
    const { accessToken } = await getCompanyAccessToken(companyId);

    const response = await axios.delete(`${API_BASE_URL}/${customMenuId}`, {
      headers: buildHeaders(accessToken),
    });

    return res.status(200).json(response.data);
  } catch (error) {
    return handleApiError(res, error, "Failed to delete custom menu");
  }
};
