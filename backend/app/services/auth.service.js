const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config");
const ApiError = require("../utils/api-error");
const MongoDB = require("../utils/mongodb.util");
const { insertWithGeneratedCode } = require("../utils/code-generator.util");
const { sanitizeReader, sanitizeStaff } = require("../utils/sanitize.util");
const { deleteUploadedFile } = require("../middlewares/upload.middleware");

const VALID_GENDERS = new Set(["Nam", "Nu", "Khac"]);

function signToken(payload) {
    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
    });
}

function normalizePhone(value) {
    if (typeof value !== "string") return "";
    return value.replace(/\s+/g, "").trim();
}

function validatePhone(phone) {
    return /^0\d{8,10}$/.test(phone) || /^\d{9,11}$/.test(phone);
}

function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function registerReader(payload = {}) {
    const HoLot = String(payload.HoLot || "").trim();
    const Ten = String(payload.Ten || "").trim();
    const DienThoai = normalizePhone(payload.DienThoai || payload.SoDienThoai || "");
    const rawEmail = typeof payload.Email === "string" ? payload.Email.trim().toLowerCase() : "";
    const MatKhau = String(payload.MatKhau || payload.password || "");
    const DiaChi = String(payload.DiaChi || "").trim();
    const Phai = payload.Phai ? String(payload.Phai).trim() : "Khac";

    if (!HoLot || !Ten) {
        throw new ApiError(400, "Họ lót và tên không được để trống.");
    }
    if (!DienThoai || !validatePhone(DienThoai)) {
        throw new ApiError(400, "Số điện thoại không hợp lệ (cần 9-11 chữ số).");
    }
    if (rawEmail && !validateEmail(rawEmail)) {
        throw new ApiError(400, "Định dạng email không hợp lệ.");
    }
    if (!MatKhau || MatKhau.length < 6) {
        throw new ApiError(400, "Mật khẩu phải có ít nhất 6 ký tự.");
    }
    if (!VALID_GENDERS.has(Phai)) {
        throw new ApiError(400, "Giới tính phải là Nam, Nu hoặc Khac.");
    }

    let ngaySinh = null;
    if (payload.NgaySinh) {
        const parsedDate = new Date(payload.NgaySinh);
        if (Number.isNaN(parsedDate.getTime())) {
            throw new ApiError(400, "Ngày sinh không hợp lệ.");
        }
        ngaySinh = parsedDate;
    }

    const docgiaCol = MongoDB.collection("docgia");
    const existingPhone = await docgiaCol.findOne({ DienThoai });
    if (existingPhone) {
        throw new ApiError(409, "Số điện thoại đã được đăng ký.");
    }

    if (rawEmail) {
        const existingEmail = await docgiaCol.findOne({ Email: rawEmail });
        if (existingEmail) {
            throw new ApiError(409, "Email đã được đăng ký.");
        }
    }

    const hashedPassword = await bcrypt.hash(MatKhau, 10);
    const now = new Date();

    const created = await insertWithGeneratedCode({
        collectionName: "docgia",
        fieldName: "MaDocGia",
        prefix: "DG",
        padLength: 4,
        buildDoc: (MaDocGia) => {
            const doc = {
                MaDocGia,
                HoLot,
                Ten,
                NgaySinh: ngaySinh,
                Phai,
                DiaChi,
                DienThoai,
                MatKhau: hashedPassword,
                AnhDaiDien: "",
                TrangThaiThe: "HoatDong",
                SoLanViPham: 0,
                DaXoa: false,
                CreatedAt: now,
                UpdatedAt: now,
            };
            if (rawEmail) {
                doc.Email = rawEmail;
            }
            return doc;
        },
    });

    const token = signToken({
        id: created._id.toString(),
        code: created.MaDocGia,
        role: "USER",
        userType: "docgia",
    });

    return {
        token,
        user: sanitizeReader(created),
    };
}

async function loginReader(payload = {}) {
    const rawLogin = String(
        payload.DienThoai || payload.SoDienThoai || payload.Email || payload.identifier || ""
    ).trim();
    const password = String(payload.MatKhau || payload.Password || payload.password || "");

    if (!rawLogin || !password) {
        throw new ApiError(400, "Vui lòng nhập số điện thoại (hoặc email) và mật khẩu.");
    }

    const normalizedPhone = normalizePhone(rawLogin);
    const normalizedEmail = rawLogin.toLowerCase();

    const reader = await MongoDB.collection("docgia").findOne({
        $or: [{ DienThoai: normalizedPhone }, { Email: normalizedEmail }],
    });

    if (!reader || reader.DaXoa === true) {
        throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
    }

    const isMatch = await bcrypt.compare(password, reader.MatKhau);
    if (!isMatch) {
        throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
    }

    if (reader.TrangThaiThe === "Khoa") {
        throw new ApiError(403, "Tài khoản độc giả đã bị khóa. Vui lòng liên hệ thủ thư.");
    }

    const token = signToken({
        id: reader._id.toString(),
        code: reader.MaDocGia,
        role: "USER",
        userType: "docgia",
    });

    return {
        token,
        user: sanitizeReader(reader),
    };
}

async function loginStaff(payload = {}) {
    const rawLogin = String(
        payload.SoDienThoai || payload.DienThoai || payload.MSNV || payload.identifier || ""
    ).trim();
    const password = String(payload.Password || payload.MatKhau || payload.password || "");

    if (!rawLogin || !password) {
        throw new ApiError(400, "Vui lòng nhập số điện thoại (hoặc MSNV) và mật khẩu.");
    }

    const normalizedPhone = normalizePhone(rawLogin);
    const normalizedCode = rawLogin.toUpperCase();

    const staff = await MongoDB.collection("nhanvien").findOne({
        $or: [{ SoDienThoai: normalizedPhone }, { MSNV: normalizedCode }],
    });

    if (!staff || staff.DaXoa === true) {
        throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
    }

    const isMatch = await bcrypt.compare(password, staff.Password);
    if (!isMatch) {
        throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
    }

    if (staff.TrangThaiThe === "Khoa") {
        throw new ApiError(403, "Tài khoản nhân viên đã bị khóa.");
    }

    const token = signToken({
        id: staff._id.toString(),
        code: staff.MSNV,
        role: staff.VaiTro,
        userType: "nhanvien",
    });

    return {
        token,
        user: sanitizeStaff(staff),
    };
}

async function getMe(authUser) {
    const unreadNotifications = await MongoDB.collection("thongbao").countDocuments({
        MaNguoiNhan: authUser.code,
        LoaiNguoiNhan: authUser.userType,
        DaDoc: false,
    });

    return {
        ...authUser.doc,
        userType: authUser.userType,
        role: authUser.role,
        unreadNotifications,
    };
}

async function updateProfile(authUser, payload = {}, file = null) {
    const now = new Date();

    if (authUser.userType === "docgia") {
        const col = MongoDB.collection("docgia");
        const existing = await col.findOne({ _id: MongoDB.toObjectId(authUser.id) });
        if (!existing || existing.DaXoa === true) {
            throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
        }

        const updates = { UpdatedAt: now };

        if (payload.HoLot !== undefined) {
            const val = String(payload.HoLot).trim();
            if (!val) throw new ApiError(400, "Họ lót không được để trống.");
            updates.HoLot = val;
        }
        if (payload.Ten !== undefined) {
            const val = String(payload.Ten).trim();
            if (!val) throw new ApiError(400, "Tên không được để trống.");
            updates.Ten = val;
        }
        if (payload.DiaChi !== undefined) {
            updates.DiaChi = String(payload.DiaChi).trim();
        }
        if (payload.Phai !== undefined) {
            const phai = String(payload.Phai).trim();
            if (!VALID_GENDERS.has(phai)) {
                throw new ApiError(400, "Giới tính phải là Nam, Nu hoặc Khac.");
            }
            updates.Phai = phai;
        }
        if (payload.NgaySinh !== undefined) {
            if (!payload.NgaySinh) {
                updates.NgaySinh = null;
            } else {
                const parsedDate = new Date(payload.NgaySinh);
                if (Number.isNaN(parsedDate.getTime())) {
                    throw new ApiError(400, "Ngày sinh không hợp lệ.");
                }
                updates.NgaySinh = parsedDate;
            }
        }
        if (payload.DienThoai !== undefined) {
            const phone = normalizePhone(payload.DienThoai);
            if (!validatePhone(phone)) {
                throw new ApiError(400, "Số điện thoại không hợp lệ.");
            }
            if (phone !== existing.DienThoai) {
                const dup = await col.findOne({ DienThoai: phone, _id: { $ne: existing._id } });
                if (dup) throw new ApiError(409, "Số điện thoại đã được đăng ký.");
                updates.DienThoai = phone;
            }
        }
        if (payload.Email !== undefined) {
            const email = String(payload.Email || "").trim().toLowerCase();
            if (email && !validateEmail(email)) {
                throw new ApiError(400, "Email không hợp lệ.");
            }
            if (email && email !== existing.Email) {
                const dup = await col.findOne({ Email: email, _id: { $ne: existing._id } });
                if (dup) throw new ApiError(409, "Email đã được đăng ký.");
                updates.Email = email;
            }
        }

        if (file) {
            updates.AnhDaiDien = `/uploads/avatars/${file.filename}`;
        }

        const updated = await col.findOneAndUpdate(
            { _id: existing._id },
            { $set: updates },
            { returnDocument: "after" }
        );

        if (file && existing.AnhDaiDien) {
            deleteUploadedFile(existing.AnhDaiDien);
        }

        return sanitizeReader(updated);
    }

    const staffCol = MongoDB.collection("nhanvien");
    const existingStaff = await staffCol.findOne({ _id: MongoDB.toObjectId(authUser.id) });
    if (!existingStaff || existingStaff.DaXoa === true) {
        throw new ApiError(404, "Không tìm thấy hồ sơ nhân viên.");
    }

    const updates = { UpdatedAt: now };
    if (payload.HoTenNV !== undefined) {
        const val = String(payload.HoTenNV).trim();
        if (!val) throw new ApiError(400, "Họ tên nhân viên không được để trống.");
        updates.HoTenNV = val;
    }
    if (payload.DiaChi !== undefined) {
        updates.DiaChi = String(payload.DiaChi).trim();
    }
    if (payload.SoDienThoai !== undefined) {
        const phone = normalizePhone(payload.SoDienThoai);
        if (!validatePhone(phone)) {
            throw new ApiError(400, "Số điện thoại không hợp lệ.");
        }
        if (phone !== existingStaff.SoDienThoai) {
            const dup = await staffCol.findOne({
                SoDienThoai: phone,
                _id: { $ne: existingStaff._id },
            });
            if (dup) throw new ApiError(409, "Số điện thoại đã được sử dụng.");
            updates.SoDienThoai = phone;
        }
    }

    const updatedStaff = await staffCol.findOneAndUpdate(
        { _id: existingStaff._id },
        { $set: updates },
        { returnDocument: "after" }
    );

    return sanitizeStaff(updatedStaff);
}

async function changePassword(authUser, payload = {}) {
    const currentPassword = String(
        payload.currentPassword || payload.MatKhauCu || payload.oldPassword || ""
    );
    const newPassword = String(
        payload.newPassword || payload.MatKhauMoi || payload.PasswordMoi || ""
    );

    if (!currentPassword || !newPassword) {
        throw new ApiError(400, "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.");
    }
    if (newPassword.length < 6) {
        throw new ApiError(400, "Mật khẩu mới phải có ít nhất 6 ký tự.");
    }
    if (newPassword === currentPassword) {
        throw new ApiError(400, "Mật khẩu mới phải khác mật khẩu hiện tại.");
    }

    const now = new Date();
    const objectId = MongoDB.toObjectId(authUser.id);

    if (authUser.userType === "docgia") {
        const col = MongoDB.collection("docgia");
        const reader = await col.findOne({ _id: objectId });
        if (!reader || reader.DaXoa === true) {
            throw new ApiError(404, "Không tìm thấy tài khoản.");
        }
        const ok = await bcrypt.compare(currentPassword, reader.MatKhau);
        if (!ok) {
            throw new ApiError(400, "Mật khẩu hiện tại không chính xác.");
        }
        const hashed = await bcrypt.hash(newPassword, 10);
        await col.updateOne({ _id: objectId }, { $set: { MatKhau: hashed, UpdatedAt: now } });
        return { message: "Đổi mật khẩu thành công." };
    }

    const staffCol = MongoDB.collection("nhanvien");
    const staff = await staffCol.findOne({ _id: objectId });
    if (!staff || staff.DaXoa === true) {
        throw new ApiError(404, "Không tìm thấy tài khoản.");
    }
    const ok = await bcrypt.compare(currentPassword, staff.Password);
    if (!ok) {
        throw new ApiError(400, "Mật khẩu hiện tại không chính xác.");
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await staffCol.updateOne({ _id: objectId }, { $set: { Password: hashed, UpdatedAt: now } });
    return { message: "Đổi mật khẩu thành công." };
}

module.exports = {
    registerReader,
    loginReader,
    loginStaff,
    getMe,
    updateProfile,
    changePassword,
};
