const bookService = require("../services/book.service");

async function list(req, res) {
    const result = await bookService.listBooks(req.query, req.user);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getById(req, res) {
    const data = await bookService.getBookById(req.params.id, req.user);
    res.json({
        success: true,
        data,
    });
}

async function create(req, res) {
    const data = await bookService.createBook(req.body, req.file);
    res.status(201).json({
        success: true,
        message: "Thêm đầu sách thành công.",
        data,
    });
}

async function update(req, res) {
    const data = await bookService.updateBook(req.params.id, req.body, req.file);
    res.json({
        success: true,
        message: "Cập nhật thông tin sách thành công.",
        data,
    });
}

async function remove(req, res) {
    const data = await bookService.softDeleteBook(req.params.id);
    res.json({
        success: true,
        message: "Đã xóa mềm sách thành công.",
        data,
    });
}

async function restore(req, res) {
    const data = await bookService.restoreBook(req.params.id);
    res.json({
        success: true,
        message: "Khôi phục sách thành công.",
        data,
    });
}

module.exports = {
    list,
    getById,
    create,
    update,
    remove,
    restore,
};
