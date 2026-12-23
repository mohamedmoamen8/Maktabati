const mongoose = require("mongoose");

class ApiFeatures {
  constructor(query, queryStr) {
    this.query = query;
    this.queryStr = queryStr;
    this.filterquery = {};
    this.searchQuery = {};
  }

  filter() {
    const excludeFields = ["search", "sort", "page", "limit", "fields", "skip"];
    let queryStr = { ...this.queryStr };
    excludeFields.forEach((el) => delete queryStr[el]);
    const queryStrString = JSON.stringify(queryStr).replace(
      /\b(gte|gt|lte|lt)\b/g,
      (match) => `$${match}`,
    );
    queryStr = JSON.parse(queryStrString);
    this.filterquery = mongoose.trusted(queryStr);
    this.query = this.query.find(mongoose.trusted(queryStr));
    return this;
  }

  sort() {
    if (this.queryStr.sort) {
      const sortBy = this.queryStr.sort.replaceAll(",", " ");
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort("-createdAt");
    }
    return this;
  }

  fieldsLimiting() {
    if (this.queryStr.fields) {
      const fields = this.queryStr.fields.split(",").join(" ");
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select("-__v");
    }
    return this;
  }

  search() {
    if (this.queryStr.search) {
      const regex = new RegExp(this.queryStr.search, "i");
      const searchObject = {
        $or: [
          { name: regex },
          { title: regex },
          { author: regex },
          { description: regex },
        ],
      };
      this.searchQuery = mongoose.trusted(searchObject);
      this.query = this.query.find(mongoose.trusted(searchObject));
    }
    return this;
  }

  pagination() {
    const page = parseInt(this.queryStr.page) || 1;
    const limit = Math.min(parseInt(this.queryStr.limit) || 10, 100);
    const skip = (page - 1) * limit;
    this.page = page;
    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}

module.exports = ApiFeatures;
