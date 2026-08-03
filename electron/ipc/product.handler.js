import { ipcMain } from 'electron';
import * as productService from '../services/product.service.js';

export const registerProductHandlers = () => {
  ipcMain.handle('product:create', (event, productData) => {
    return productService.createProduct(productData);
  });

  ipcMain.handle('product:getAll', () => {
    return productService.getAllProducts();
  });

  ipcMain.handle('product:getById', (event, productId) => {
    return productService.getProductById(productId);
  });

  ipcMain.handle('product:update', (event, productId, productData) => {
    return productService.updateProduct(productId, productData);
  });

  ipcMain.handle('product:delete', (event, productId) => {
    return productService.deleteProduct(productId);
  });
};