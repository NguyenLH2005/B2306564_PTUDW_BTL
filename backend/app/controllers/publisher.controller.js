const publisherService = require("../services/publisher.service");

async function list(req, res) {
    const result = await publisherService.listPublishers(req.query);
    res.json({
        success: true,
        data: result.items,
        pagination: result.pagination,
    });
}

async function getById(req, res) {
    const data = await publisherService.getPublisherById(req.params.id);
    res.json({
        success: true,
        data,
    });
}

async function create(req, res) {
    const data = await publisherService.createPublisher(req.body);
    res.status(201).json({
        success: true,
        message: "Thêm nhà xuất bản thành công.",
        data,
    });
}

async function update(req, res) {
    const data = await publisherService.updatePublisher(req.params.id, req.body);
    res.json({
        success: true,
        message: "Cập nhật nhà xuất bản thành công.",
        data,
    });
}

async function remove(req, res) {
    const data = await publisherService.deletePublisher(req.params.id);
    res.json({
        success: true,
        message: "Xóa nhà xuất bản thành công.",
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
