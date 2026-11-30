export function validateForm(data) {
    console.log("Validating......");

    const errors = [];

    // Validate that fname is not empty
    if (data.fname.trim() === '') {
        errors.push("First Name must be entered");
    }
    // Validate that lname is not empty
    if (data.lname.trim() === '') {
        errors.push("Last Name must be entered");
    }
    // Validated whether the selected value from a select is the correct set of values
    const validSelect = ['none', 'person', 'work', 'school'];
    if (!validSelect.includes(data.meet)) {
        errors.push("Invalid meeting location selected");
    }
    // Validate that if checkbox is selected, that the value is correct
    const validCheck = ['yes'];
    if (!validCheck.includes(data.mailingList) && data.mailingList) {
        errors.push("Invalid checkbox value");
    }
    // Validate that the correct method value is selected
    const validMethod = ['HTML', 'text'];
    if (!validMethod.includes(data.emailFormat)) {
        errors.push("Invalid email format selected");
    }

    // Return result
    console.log(errors);
    return {
        isValid: errors.length === 0,
        errors
    };
}