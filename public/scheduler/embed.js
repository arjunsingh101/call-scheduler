;(function() {
  'use strict'

  var BASE_URL = document.currentScript ? 
    new URL(document.currentScript.src).origin : 
    window.location.origin

  function createWidget(container, config) {
    var orgId = config.organizationId || container.getAttribute('data-org-id')
    var color = config.primaryColor || container.getAttribute('data-color') || '#6ee7b7'
    var title = config.title || container.getAttribute('data-title') || 'Book a Call'

    if (!orgId) {
      console.error('[CallScheduler] organizationId is required')
      return
    }

    var iframe = document.createElement('iframe')
    iframe.src = BASE_URL + '/embed?orgId=' + encodeURIComponent(orgId) +
      '&color=' + encodeURIComponent(color) +
      '&title=' + encodeURIComponent(title)
    iframe.style.cssText = 'width:100%;height:600px;border:none;border-radius:16px;'
    iframe.setAttribute('allowtransparency', 'true')
    iframe.setAttribute('scrolling', 'no')

    container.appendChild(iframe)
  }

  // Auto-initialize elements with data-scheduler attribute
  function init() {
    var containers = document.querySelectorAll('[data-scheduler]')
    containers.forEach(function(el) {
      createWidget(el, {})
    })
  }

  // Expose global API
  window.CallScheduler = {
    init: createWidget,
    autoInit: init
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
