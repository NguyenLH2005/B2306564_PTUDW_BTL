const MongoDB = require("../utils/mongodb.util");
const borrowService = require("./borrow.service");

function getLast12MonthsList(referenceDate = new Date()) {
    const months = [];
    for (let offset = 11; offset >= 0; offset--) {
        const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
        const year = d.getFullYear();
        const monthNum = d.getMonth() + 1;
        const key = `${year}-${String(monthNum).padStart(2, "0")}`;
        months.push({
            month: key,
            label: `${String(monthNum).padStart(2, "0")}/${year}`,
            borrowCount: 0,
            returnCount: 0,
            fineIssued: 0,
            fineCollected: 0,
        });
    }
    return months;
}

async function getDashboardSummary() {
    await borrowService.syncExpiredApprovedBorrows();
    const now = new Date();

    const bookCol = MongoDB.collection("sach");
    const readerCol = MongoDB.collection("docgia");
    const borrowCol = MongoDB.collection("theodoimuonsach");

    const startWindow = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);

    const [
        bookTotalsAgg,
        totalReaders,
        activeReaders,
        blacklistedReaders,
        statusCountsAgg,
        fineTotalsAgg,
        overdueListAgg,
        monthlyBorrowsAgg,
        monthlyFinesIssuedAgg,
        monthlyFinesPaidAgg,
        topBooksAgg,
        topReadersAgg,
    ] = await Promise.all([
        bookCol
            .aggregate([
                { $match: { DaXoa: { $ne: true } } },
                {
                    $group: {
                        _id: null,
                        totalBookTitles: { $sum: 1 },
                        totalBookCopies: { $sum: { $ifNull: ["$SoQuyen", 0] } },
                        availableBookCopies: { $sum: { $ifNull: ["$SoQuyenConLai", 0] } },
                    },
                },
            ])
            .toArray(),

        readerCol.countDocuments({ DaXoa: { $ne: true } }),
        readerCol.countDocuments({ DaXoa: { $ne: true }, TrangThaiThe: "HoatDong" }),
        readerCol.countDocuments({ DaXoa: { $ne: true }, TrangThaiThe: "DanhSachDen" }),

        borrowCol
            .aggregate([{ $group: { _id: "$TrangThai", count: { $sum: 1 } } }])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        TrangThaiPhat: { $in: ["ChuaThanhToan", "DaThanhToan"] },
                    },
                },
                {
                    $group: {
                        _id: "$TrangThaiPhat",
                        totalAmount: { $sum: { $ifNull: ["$TienPhat", 0] } },
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        TrangThai: "DangMuon",
                        HanTra: { $lt: now },
                    },
                },
                {
                    $lookup: {
                        from: "docgia",
                        localField: "MaDocGia",
                        foreignField: "MaDocGia",
                        as: "_docgia",
                    },
                },
                {
                    $lookup: {
                        from: "sach",
                        localField: "MaSach",
                        foreignField: "MaSach",
                        as: "_sach",
                    },
                },
                {
                    $addFields: {
                        DocGia: { $arrayElemAt: ["$_docgia", 0] },
                        Sach: { $arrayElemAt: ["$_sach", 0] },
                    },
                },
                {
                    $project: {
                        _docgia: 0,
                        _sach: 0,
                        "DocGia.MatKhau": 0,
                    },
                },
                { $sort: { HanTra: 1 } },
                { $limit: 20 },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                { $match: { NgayDangKy: { $gte: startWindow } } },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: "$NgayDangKy",
                                timezone: "+07:00",
                            },
                        },
                        count: { $sum: 1 },
                    },
                },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        NgayTra: { $gte: startWindow },
                        TienPhat: { $gt: 0 },
                    },
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: "$NgayTra",
                                timezone: "+07:00",
                            },
                        },
                        returnCount: { $sum: 1 },
                        totalFine: { $sum: "$TienPhat" },
                    },
                },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        TrangThaiPhat: "DaThanhToan",
                        NgayThanhToanPhat: { $gte: startWindow },
                    },
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: "$NgayThanhToanPhat",
                                timezone: "+07:00",
                            },
                        },
                        totalPaid: { $sum: "$TienPhat" },
                    },
                },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        TrangThai: { $in: ["DaDuyet", "DangMuon", "DaTra"] },
                    },
                },
                {
                    $group: {
                        _id: "$MaSach",
                        borrowCount: { $sum: 1 },
                    },
                },
                { $sort: { borrowCount: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: "sach",
                        localField: "_id",
                        foreignField: "MaSach",
                        as: "_sach",
                    },
                },
                {
                    $addFields: {
                        Sach: { $arrayElemAt: ["$_sach", 0] },
                    },
                },
                { $project: { _sach: 0 } },
            ])
            .toArray(),

        borrowCol
            .aggregate([
                {
                    $match: {
                        TrangThai: { $in: ["DaDuyet", "DangMuon", "DaTra"] },
                    },
                },
                {
                    $group: {
                        _id: "$MaDocGia",
                        borrowCount: { $sum: 1 },
                    },
                },
                { $sort: { borrowCount: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: "docgia",
                        localField: "_id",
                        foreignField: "MaDocGia",
                        as: "_docgia",
                    },
                },
                {
                    $addFields: {
                        DocGia: { $arrayElemAt: ["$_docgia", 0] },
                    },
                },
                { $project: { _docgia: 0, "DocGia.MatKhau": 0 } },
            ])
            .toArray(),
    ]);

    const bookTotals = bookTotalsAgg[0] || {
        totalBookTitles: 0,
        totalBookCopies: 0,
        availableBookCopies: 0,
    };

    const statusCounts = {
        ChoDuyet: 0,
        DaDuyet: 0,
        DangMuon: 0,
        DaTra: 0,
        TuChoi: 0,
        DaHuy: 0,
        QuaHanNhan: 0,
        QuaHanTra: overdueListAgg.length,
    };
    for (const row of statusCountsAgg) {
        if (row._id && Object.prototype.hasOwnProperty.call(statusCounts, row._id)) {
            statusCounts[row._id] = row.count;
        }
    }

    let unpaidFinesTotal = 0;
    let unpaidFinesCount = 0;
    let paidFinesTotal = 0;
    for (const row of fineTotalsAgg) {
        if (row._id === "ChuaThanhToan") {
            unpaidFinesTotal = row.totalAmount;
            unpaidFinesCount = row.count;
        } else if (row._id === "DaThanhToan") {
            paidFinesTotal = row.totalAmount;
        }
    }

    const monthlyChart = getLast12MonthsList(now);
    const monthMap = Object.fromEntries(monthlyChart.map((m) => [m.month, m]));

    for (const row of monthlyBorrowsAgg) {
        if (monthMap[row._id]) {
            monthMap[row._id].borrowCount = row.count;
        }
    }
    for (const row of monthlyFinesIssuedAgg) {
        if (monthMap[row._id]) {
            monthMap[row._id].returnCount = row.returnCount;
            monthMap[row._id].fineIssued = row.totalFine;
        }
    }
    for (const row of monthlyFinesPaidAgg) {
        if (monthMap[row._id]) {
            monthMap[row._id].fineCollected = row.totalPaid;
        }
    }

    const overdueBorrows = overdueListAgg.map((b) => {
        const soNgayQuaHan = Math.max(1, borrowService.calculateOverdueDays(b.HanTra, now));
        const donGia = Number(b.Sach?.DonGia || 0);
        return {
            ...b,
            QuaHan: true,
            SoNgayQuaHan: soNgayQuaHan,
            PhiTreTamTinh: Math.min(soNgayQuaHan * 2000, donGia),
        };
    });

    return {
        totals: {
            totalBookTitles: bookTotals.totalBookTitles,
            totalBookCopies: bookTotals.totalBookCopies,
            availableBookCopies: bookTotals.availableBookCopies,
            totalReaders,
            activeReaders,
            blacklistedReaders,
            unpaidFinesTotal,
            unpaidFinesCount,
            paidFinesTotal,
            overdueBorrowsCount: overdueBorrows.length,
        },
        statusCounts,
        monthlyChart,
        overdueBorrows,
        topBooks: topBooksAgg.map((item) => ({
            MaSach: item._id,
            borrowCount: item.borrowCount,
            TenSach: item.Sach?.TenSach || item._id,
            HinhAnh: item.Sach?.HinhAnh || "",
            NguonGoc: item.Sach?.NguonGoc || "",
            SoQuyenConLai: item.Sach?.SoQuyenConLai ?? 0,
            Sach: item.Sach || null,
        })),
        topReaders: topReadersAgg.map((item) => ({
            MaDocGia: item._id,
            borrowCount: item.borrowCount,
            HoTen: item.DocGia ? `${item.DocGia.HoLot} ${item.DocGia.Ten}`.trim() : item._id,
            DienThoai: item.DocGia?.DienThoai || "",
            TrangThaiThe: item.DocGia?.TrangThaiThe || "",
            DocGia: item.DocGia || null,
        })),
    };
}

module.exports = {
    getDashboardSummary,
};
