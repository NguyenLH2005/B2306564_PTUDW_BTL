const categoryService = require("../services/category.service");

async function list(req, res) {
    const result = await categoryService.listCategories(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getById(req, res) {
    const data = await categoryService.getCategoryById(req.params.id);
    res.json({
        success: true,
        data,
    });
}

async function create(req, res) {
    const data = await categoryService.createCategory(req.body);
    res.status(201).json({
        success: true,
        message: "Thêm thể loại thành công.",
        data,
    });
}

async function update(req, res) {
    const data = await categoryService.updateCategory(req.params.id, req.body);
    res.json({
        success: true,
        message: "Cập nhật thể loại thành công.",
        data,
    });
}

async function remove(req, res) {
    const data = await categoryService.deleteCategory(req.params.id);
    res.json({
        success: true,
        message: "Xóa thể loại thành công.",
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
