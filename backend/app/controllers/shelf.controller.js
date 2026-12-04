const shelfService = require("../services/shelf.service");

async function list(req, res) {
    const result = await shelfService.listShelves(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getById(req, res) {
    const data = await shelfService.getShelfById(req.params.id);
    res.json({
        success: true,
        data,
    });
}

async function create(req, res) {
    const data = await shelfService.createShelf(req.body);
    res.status(201).json({
        success: true,
        message: "Thêm kệ sách thành công.",
        data,
    });
}

async function update(req, res) {
    const data = await shelfService.updateShelf(req.params.id, req.body);
    res.json({
        success: true,
        message: "Cập nhật kệ sách thành công.",
        data,
    });
}

async function remove(req, res) {
    const data = await shelfService.deleteShelf(req.params.id);
    res.json({
        success: true,
        message: "Xóa kệ sách thành công.",
        data,
    });
}

module.exports = {
    list,
    getById,
    create,
    update,
    remove,
};
