

**Question:** Write down the URL of the products endpoint and three fields that every product has.
URL: https://api.practicesoftwaretesting.com/products

id, name and price


**Question:** The website and the API show the same products. Why?

That is because the website fetch data from the API



**Question:** Run `npx playwright show-report`. What do you see? How can this report help you when a test fails?

I get a website with the test info, It helps by highlights test failures.



**Question:** Which status code did you get for the product that does not exist? Is this the code you expected? Why?

Status code: 404, 

yes I expended it, it was "Not Found"



**Question:** Why is it important to test the wrong password and the missing token too, not only the happy path?

Testing "happy" path proves that valid users can get in, not that unauthorized users are kept out.



**Question:** Why does an API split a long list into pages?

Mostly for performance, You don't need to send millions of records when the user only sees and interact with a small amount at a time