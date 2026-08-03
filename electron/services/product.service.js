// electron/services/product.service.js
import * as productRepository from '../repositories/product.repository.js';

// Create a new product and log initial price in history
export const createProduct = (productData) => {
  const productName = productData.name;
  const productCategory = productData.category;
  const pricePerTrolley = productData.price_per_trolley;
  const pricePerDumper = productData.price_per_dumper;

  if (!productName || productName.trim().length === 0) {
    throw new Error('Product name is required');
  }

  if (!productCategory) {
    throw new Error('Product category is required');
  }

  if (!pricePerTrolley || pricePerTrolley <= 0) {
    throw new Error('Price per trolley must be greater than zero');
  }

  if (!pricePerDumper || pricePerDumper <= 0) {
    throw new Error('Price per dumper must be greater than zero');
  }

  const createdProduct = productRepository.insertProduct(productData);

  // Log initial price in audit trail
  const priceHistoryData = {
    productId: createdProduct.productId,
    oldPricePerTrolley: null,
    newPricePerTrolley: pricePerTrolley,
    oldPricePerDumper: null,
    newPricePerDumper: pricePerDumper,
    changeReason: 'Initial price',
  };

  productRepository.insertPriceHistory(priceHistoryData);

  return createdProduct;
};

// Retrieve all products
export const getAllProducts = () => {
  const productList = productRepository.selectAllProducts();
  return productList;
};

// Retrieve a single product with its price history
export const getProductById = (productId) => {
  const productRecord = productRepository.selectProductById(productId);
  if (!productRecord) {
    throw new Error(`Product with identifier ${productId} not found`);
  }

  const priceHistory = productRepository.selectPriceHistoryByProductId(productId);

  return {
    ...productRecord,
    priceHistory,
  };
};

// Update a product and log price changes in audit trail
export const updateProduct = (productId, productData) => {
  const existingProduct = productRepository.selectProductById(productId);
  if (!existingProduct) {
    throw new Error(`Product with identifier ${productId} not found`);
  }

  const newPricePerTrolley = productData.price_per_trolley;
  const newPricePerDumper = productData.price_per_dumper;
  const priceChangeReason = productData.reason;

  if (!priceChangeReason || priceChangeReason.trim().length === 0) {
    throw new Error('Reason for price change is required');
  }

  const priceChanged =
    existingProduct.price_per_trolley !== newPricePerTrolley ||
    existingProduct.price_per_dumper !== newPricePerDumper;

  if (priceChanged) {
    const priceHistoryData = {
      productId: productId,
      oldPricePerTrolley: existingProduct.price_per_trolley,
      newPricePerTrolley: newPricePerTrolley,
      oldPricePerDumper: existingProduct.price_per_dumper,
      newPricePerDumper: newPricePerDumper,
      changeReason: priceChangeReason,
    };

    productRepository.insertPriceHistory(priceHistoryData);
  }

  const updatedProduct = productRepository.updateProduct(productId, productData);
  return updatedProduct;
};

// Delete a product and its associated price history
export const deleteProduct = (productId) => {
  const existingProduct = productRepository.selectProductById(productId);
  if (!existingProduct) {
    throw new Error(`Product with identifier ${productId} not found`);
  }

  return productRepository.deleteProduct(productId);
};