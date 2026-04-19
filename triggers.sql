USE smart_retail_db;

DROP TRIGGER IF EXISTS before_product_update;
DROP TRIGGER IF EXISTS before_product_insert;

DELIMITER //

CREATE TRIGGER before_product_update 
BEFORE UPDATE ON products
FOR EACH ROW
BEGIN
    IF NEW.stock = 0 THEN
        SET NEW.status = 'Out of Stock';
    ELSEIF NEW.stock < 10 THEN
        SET NEW.status = 'Low Stock';
    ELSE
        SET NEW.status = 'In Stock';
    END IF;
END //

CREATE TRIGGER before_product_insert 
BEFORE INSERT ON products
FOR EACH ROW
BEGIN
    IF NEW.stock = 0 THEN
        SET NEW.status = 'Out of Stock';
    ELSEIF NEW.stock < 10 THEN
        SET NEW.status = 'Low Stock';
    ELSE
        SET NEW.status = 'In Stock';
    END IF;
END //

DELIMITER ;
